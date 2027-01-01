"""Offline six-direction pose audit. Inputs are decoded, registered layers."""
import numpy as np
from PIL import Image


def cameras(elevation):
    """World metres to screen metres, signed vertical axis down."""
    a = np.radians([150, 90, 30, -30, -90, -150])
    c, s = np.cos(a), np.sin(a)
    t = np.radians(elevation)
    return np.array([[-c, s, s*0], [s*np.sin(t), c*np.sin(t), -np.cos(t)*np.ones(6)]]).transpose(2, 0, 1)


def overlap(a, b):
    union = (a | b).sum()
    if not union:
        raise ValueError('Empty layers')
    return float((a & b).sum() / union)


def mask(layer, ppm, scale, origin=None, size=(280, 160)):
    """Retain signed actor pins or reproduce the VF02 ink-centred score."""
    if min(ppm, scale) <= 0:
        raise ValueError('Scale')
    ratio = scale / ppm
    alpha = layer.getchannel('A')
    if origin is None:
        alpha = alpha.crop(alpha.getbbox())
    w, h = (max(1, round(x*ratio)) for x in alpha.size)
    if origin is None:
        xy = ((size[0]-w)//2, (size[1]-h)//2)
    else:
        xy = tuple(round(x-y*ratio) for x, y in zip((size[0]//2, size[1]*2//3), origin))
    out = Image.new('L', size)
    out.paste(alpha.resize((w, h), Image.Resampling.BOX), xy)
    return np.asarray(out) > 75


def landmarks(ink):
    """Image landmarks only. Never infer hidden joint positions from a contour."""
    y, x = np.nonzero(ink)
    if not len(x):
        raise ValueError('Empty contour')
    top, bottom = y.min(), y.max()
    points = [(np.median(x[y <= top+2]), top), (np.median(x[y >= bottom-2]), bottom)]
    for q in (.22, .45, .68, .84):
        row = top + q*(bottom-top)
        near = abs(y-row)
        span = x[near <= max(1, near.min())]
        points.extend([(span.min(), row), (span.max(), row)])
    return np.array(points)


def contact_drift(points, travel, ppm):
    """Measure a tracked support point in world space during one contact."""
    a, b = np.asarray(points), np.asarray(travel)
    if a.ndim != 2 or a.shape != b.shape or not len(a) or ppm <= 0:
        raise ValueError('Contact dimensions')
    track = a + b
    return np.linalg.norm(track - track[0], axis=1) * ppm


def orientation_step(first, second):
    """Shortest world rotation in degrees, including twist. Reject reflected or scaled axes."""
    a, b = (np.asarray(m, dtype=float) for m in (first, second))
    if a.shape != b.shape or a.shape[-2:] != (3, 3):
        raise ValueError('Rotation shape')
    for m in (a, b):
        if (not np.isfinite(m).all() or
                not np.allclose(m @ m.swapaxes(-1, -2), np.eye(3), atol=1e-6, rtol=0) or
                (np.linalg.det(m) <= 0).any()):
            raise ValueError('Expected proper rotation')
    delta = b @ a.swapaxes(-1, -2)
    cosine = (np.trace(delta, axis1=-2, axis2=-1) - 1) / 2
    return np.degrees(np.arccos(np.clip(cosine, -1, 1)))
