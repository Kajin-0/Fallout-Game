"""Compare one reviewed frame and its replacement in the native pixel grid."""
from math import hypot, isfinite
from PIL import Image, ImageChops, ImageFilter


def mask(image, threshold=128):
    return image.getchannel('A').point(lambda a: 255 if a >= threshold else 0)


def area(image):
    return sum(n * count for n, count in enumerate(image.histogram())) / 255


def structure(image, region, threshold):
    m = mask(image, threshold)
    if region is None:
        return m
    l, t, r, b = region
    if not (0 <= l < r <= image.width and 0 <= t < b <= image.height):
        raise ValueError('Structural region outside source')
    out = Image.new('L', image.size)
    out.paste(m.crop(region), (l, t))
    return out


def fit(original, replacement, contact, *, threshold=128, regions=(None, None), landmarks=()):
    """Estimate a similarity transform without rotation, shear or axis stretch.

    Return the paint-origin translation in native pixels. The caller supplies
    the native contact, including off-image contacts. Alpha below threshold
    is discounted. Proximity or a good score alone cannot authorize a fit.
    """
    # Regions are measured structural boxes, not output crops. Each
    # landmark is a corresponding pair of (native, replacement) points.
    a = structure(original, regions[0], threshold)
    b = structure(replacement, regions[1], threshold)
    if len(contact) != 2 or any(not all(map(isfinite, (*m, *n))) for m, n in landmarks):
        raise ValueError('Invalid correspondence')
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
    def score(unit, dx, dy):
        placed = b.transform(grid, Image.Transform.AFFINE,
                             (1/unit, 0, -(dx+pad)/unit, 0, 1/unit, -(dy+pad)/unit),
                             Image.Resampling.BILINEAR)
        agreement = overlap(visible, placed)
        rim = overlap(outline, edge(placed))
        pin = max((hypot(px-unit*qx-dx, py-unit*qy-dy)
                   for (px, py), (qx, qy) in landmarks), default=0)
        # A single pixel matters more on a foot than on a tree crown.
        # Charge for both axes so a shifted crop cannot win on area alone.
        bottom = abs(v*unit+dy-d)
        drift = max(abs(unit*ratio-1) for ratio in ratios)
        loss = .025*min(5, bottom) + .05*min(6, pin) + .8*drift
        return (.72*agreement+.28*rim-loss, agreement, rim, pin)

    def trial(scale, ix, iy):
        dx, dy = cx-(x+u)*scale/2+ix, cy-(y+v)*scale/2+iy
        return score(scale, dx, dy), scale, ix, iy, dx, dy

    # Search both register estimates and intermediate densities. Refine
    # around the best result with half- and quarter-pixel translations.
    bases = [unit, 1/ratios[0], 1/ratios[1], unit*.96, unit*1.04]
    if len(landmarks) >= 2:
        (p0, q0), (p1, q1) = landmarks[:2]
        length = hypot(q1[0]-q0[0], q1[1]-q0[1])
        if length:
            bases.append(hypot(p1[0]-p0[0], p1[1]-p0[1])/length)
    best = trial(unit, 0, 0)
    if best[0][0] < 1-1e-9:
        for z in dict.fromkeys(bases):
            if not .75*unit <= z <= 1.25*unit:
                continue
            for i in (0, -1, 1):
                for j in (0, -1, 1):
                    best = max(best, trial(z, i, j), key=lambda a: a[0][0])
        for step, pitch in ((.01, .5), (.0025, .25)):
            _, z, a0, b0, *_ = best
            for delta in (0, -step, step):
                for i in (0, -pitch, pitch):
                    for j in (0, -pitch, pitch):
                        best = max(best, trial(z*(1+delta), a0+i, b0+j), key=lambda a: a[0][0])
    (_, fill, rim, landmark), unit, ix, iy, dx, dy = best
    errors = [abs(q*unit-1) for q in ratios]
    extent = [replacement.width*unit, replacement.height*unit]
    pivot = [(p-delta)/n for p, delta, n in zip(contact, (dx, dy), extent)]
    return dict(unit=unit, shift=[dx, dy], extent=extent, pivot=pivot, fill=fill,
                edge=rim, dimensions=errors, native=a.getbbox(), paint=b.getbbox(),
                residual=[ix, iy], landmark=landmark,
                quantized=all(e*size <= max(1, .02*size) for e, size in zip(errors, (r-l, d-t))),
                bottom=abs(v*unit+dy-d))


def check_replacement(original, replacement, contact, identity, expected):
    if identity != expected:
        raise ValueError('Different source, orientation or state')
    result = fit(original, replacement, contact)
    if max(result['dimensions']) > .02 or result['bottom'] > 1 or result['fill'] < .93 or result['edge'] < .70:
        raise ValueError('Check the crop, support and outline before registering this view')
    return result
