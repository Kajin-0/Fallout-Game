"""Compare one reviewed frame and its replacement in the native pixel grid."""
from math import isfinite
from PIL import Image, ImageChops, ImageFilter


def mask(image, threshold=128):
    return image.getchannel('A').point(lambda a: 255 if a >= threshold else 0)


def area(image):
    return sum(n * count for n, count in enumerate(image.histogram())) / 255


def fit(original, replacement, contact, *, threshold=128):
    """Estimate a similarity transform without rotation, shear or axis stretch.

    Return the paint-origin translation in native pixels. The caller supplies
    the native contact, including off-image contacts. Alpha below threshold
    is discounted. Proximity or a good score alone cannot authorize a fit.
    """
    a, b = mask(original), mask(replacement, threshold)
    if not a.getbbox() or not b.getbbox() or not all(map(isfinite, contact)):
        raise ValueError('Empty silhouette or invalid support')
    l, t, r, d = a.getbbox()
    x, y, u, v = b.getbbox()
    ratios = ((u - x) / (r - l), (v - y) / (d - t))
    unit = 2 / sum(ratios)
    cx, cy = (l + r) / 2, (t + d) / 2
    # Visible centres seed the fit. Register the perimeter as well as
    # filled pixels, so a large solid face cannot swallow a bent support.
    pad = 4
    grid = (original.width + pad * 2, original.height + pad * 2)
    visible = Image.new('L', grid)
    visible.paste(a, (pad, pad))
    def edge(m):
        return ImageChops.subtract(m, m.filter(ImageFilter.MinFilter(3)))
    outline = edge(visible)
    def overlap(m, n):
        return area(ImageChops.darker(m, n)) / max(1, area(ImageChops.lighter(m, n)))
    def score(dx, dy):
        placed = b.transform(grid, Image.Transform.AFFINE,
                             (1/unit, 0, -(dx+pad)/unit, 0, 1/unit, -(dy+pad)/unit),
                             Image.Resampling.BILINEAR)
        agreement = overlap(visible, placed)
        rim = overlap(outline, edge(placed))
        return (.7*agreement+.3*rim, agreement, rim)
    dx, dy = cx - (x+u)*unit/2, cy - (y+v)*unit/2
    choices = [(score(dx+i, dy+j), i, j) for i in (0, -1, 1) for j in (0, -1, 1)]
    (_, fill, rim), ix, iy = max(choices, key=lambda q: q[0][0])
    dx, dy = dx+ix, dy+iy
    errors = [abs(q*unit-1) for q in ratios]
    extent = [replacement.width*unit, replacement.height*unit]
    pivot = [(p-delta)/n for p, delta, n in zip(contact, (dx, dy), extent)]
    return dict(unit=unit, shift=[dx, dy], extent=extent, pivot=pivot, fill=fill,
                edge=rim, dimensions=errors, native=a.getbbox(), paint=b.getbbox(),
                residual=[ix, iy], bottom=abs(v*unit+dy-d))


def check_replacement(original, replacement, contact, identity, expected):
    if identity != expected:
        raise ValueError('Different source, orientation or state')
    result = fit(original, replacement, contact)
    if max(result['dimensions']) > .02 or result['bottom'] > 1 or result['fill'] < .93 or result['edge'] < .70:
        raise ValueError('Check the crop, support and outline before registering this view')
    return result
