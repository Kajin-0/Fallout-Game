"""Cross sections and material motion in a moving bone frame."""

import numpy as np


def section(xyz, faces, station, *, rays=96, radius=0.15):
    """Return the inner envelope of a triangular surface around a local z axis.

    Intersect triangles with the station plane, then cast evenly spaced
    planar rays from the bone to the nearest visible segment. Leave gaps
    unmeasured where the section blends into the body. This can include
    folds and adjacent surfaces. It does not estimate hidden anatomy.
    """
    if radius <= 0 or rays < 8:
        raise ValueError("Invalid sampling extent")
    h = xyz[:, 2] - station
    positive = h[faces] > 0
    t = faces[positive.any(1) & ~positive.all(1)]
    u = np.roll(t, 1, axis=1)
    hit = (h[t] > 0) != (h[u] > 0)
    i, j = t[hit], u[hit]
    fraction = h[i] / (h[i] - h[j])
    pts = xyz[i, :2] + fraction[:, None] * (xyz[j, :2] - xyz[i, :2])
    a = pts[::2]
    b = pts[1::2] - a
    theta = np.arange(rays) * (2.0 * np.pi / rays)
    x, y = np.cos(theta)[:, None], np.sin(theta)[:, None]
    det = x * b[:, 1] - y * b[:, 0]
    with np.errstate(divide="ignore", invalid="ignore"):
        d = (a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) / det
        v = (a[:, 0] * y - a[:, 1] * x) / det
    valid = (v >= -1e-10) & (v <= 1 + 1e-10) & (d <= radius) & (d > 0)
    near = np.where(valid, d, np.inf).min(axis=1, initial=np.inf)
    near[~np.isfinite(near)] = np.nan
    if not np.isfinite(near).all():
        return near, None
    area = 0.5 * np.sin(2 * np.pi / rays) * np.dot(near, np.roll(near, 1))
    return near, area


def band_motion(rest, current):
    """Corresponding material samples, with z along the humerus in both poses."""
    if rest.shape != current.shape or rest.ndim != 2 or rest.shape[1] != 3:
        raise ValueError("Expected matched material points")
    cross = rest[:, 0] * current[:, 1] - rest[:, 1] * current[:, 0]
    dot = (rest[:, :2] * current[:, :2]).sum(axis=1)
    return current[:, 2] - rest[:, 2], np.arctan2(cross, dot)
