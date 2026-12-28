"""Find original frame footprints on unnumbered or assembled old sheets.
Candidates are evidence for review, never an automatic approval list.
"""
import ctypes as C
import numpy as np
from PIL import Image, ImageFilter
from frames import image_at


class Hit(C.Structure):
    _fields_ = [('x', C.c_int), ('y', C.c_int), ('error', C.c_double)]


def scan(library):
    match = C.CDLL(str(library)).guide_scan
    match.argtypes = [C.c_void_p, C.c_int, C.c_int, C.c_void_p, C.c_int, C.c_int,
                      C.c_int, C.POINTER(Hit), C.c_int]
    match.restype = C.c_int
    return match


def original(dat, p):
    tags = p['tags']
    value = lambda key: int(next(x for x in tags if x.startswith(key)).split('-')[1])
    (w, h), _, data, _, _ = image_at(dat.read(p['projectArt']), value('turn-'), value('key-'))
    im = Image.frombytes('P', (w, h), data)
    im.putpalette(bytes(min(255, round(x*255/63)) for x in dat.read('color.pal')[:768]))
    return rgba(im)


def rgba(im):
    pixel = im.convert('RGBA')
    pixel.putalpha(Image.fromarray((np.array(im) != 0).astype('uint8') * 255))
    return pixel


def search(match, page, im, trim=0):
    """Use interior pixels to locate panels partly occluded in a wall run."""
    ink = np.array(im.convert('L'))
    alpha = im.getchannel('A')
    if trim:
        alpha = alpha.filter(ImageFilter.MinFilter(1+trim*2))
    y, x = np.where(np.asarray(alpha) != 0)
    if len(x) < 24 or ink[y, x].max() < 33 or ink[y,x].std() < 3:
        return []
    tone = ink[y, x]
    order = np.argsort(tone)
    # Rank nonadjacent light and dark probes first. Exact comparison includes
    # all remaining samples in a fixed, spatially distributed order.
    bright, dark = order[-max(3, len(x)//10):], order[:max(3, len(x)//8)]
    i = bright[-max(1,len(bright)//6)]
    j = dark[np.argmax(abs(x[i]-x[dark]) + abs(y[i]-y[dark]))]
    k = bright[np.argmax(abs(x[i]-x[bright]) + abs(y[i]-y[bright]))]
    ids = np.random.default_rng(2274).permutation(len(x))
    ids = np.r_[i, j, k, ids[(ids != i) & (ids != j) & (ids != k)]]
    pts = np.column_stack((x, y, tone))[ids].astype(np.int32)
    assert page.flags.c_contiguous and page.dtype == np.uint8
    buf = (Hit * 5)()
    n = match(page.ctypes.data, page.shape[1], page.shape[0], pts.ctypes.data,
              len(pts), im.width, im.height, buf, len(buf))
    hits = []
    for hit in buf[:n]:
        sample = page[hit.y+y, hit.x+x]
        r = np.corrcoef(sample, tone)[0, 1] if sample.std() and tone.std() else 0
        hits.append(dict(x=hit.x, y=hit.y, mae=round(hit.error, 3),
                         ncc=round(float(r), 4), trim=trim, samples=len(tone)))
    return hits


def predict(box, old_size, size, anchors=(), affine=None):
    """Transfer a half-open guide rectangle, without changing the object pivot.

    anchors are (x,y,dx,dy) measured in guide pixels. Reject isolated
    displacement by taking a local median. For a cropped subpage, use its
    independently calibrated old-to-remaster transform instead.
    """
    x, y, r, b = box
    w, h = old_size
    if not (0 <= x < r <= w and 0 <= y < b <= h):
        raise ValueError('Outside guide')
    corners = np.array([[x,y], [r,y], [x,b], [r,b]], dtype=float)
    if affine is None:
        if len(anchors) >= 5:
            marks = np.asarray(anchors, dtype=float)
            distances = ((marks[:, :2]-corners.mean(axis=0))**2).sum(axis=1)
            nearby = marks[distances.argsort()[:7]]
            corners += np.median(nearby[:, 2:4], axis=0)
        corners *= np.divide(size, old_size)
    else:
        transform = np.asarray(affine, dtype=float)
        corners = corners @ transform[:, :2].T + transform[:, 2]
    left, top, right, bottom = np.rint(np.r_[corners.min(axis=0),
                                               corners.max(axis=0)]).astype(int).tolist()
    if not (0 <= left < right <= size[0] and 0 <= top < bottom <= size[1]):
        raise ValueError('Outside paint page')
    return [left, top, right, bottom]
