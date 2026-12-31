"""Measure local profiles by intersecting mesh triangles with parallel planes."""
import numpy as np


def sample(vertices, triangles, offsets, directions=48):
    """Outer radial envelope in a local frame whose axis is Z.

    Each row is a station. Uncovered rays return NaN and a face ID of -1.
    Exclude other objects or nearby limbs beforehand. Disconnected surfaces
    and concavities can share a radius, so check continuity separately.
    """
    v = np.asarray(vertices, dtype=float)
    f = np.asarray(triangles)
    z = np.asarray(offsets, dtype=float)
    if v.ndim != 2 or v.shape[1] != 3 or f.ndim != 2 or f.shape[1] != 3:
        raise ValueError('Expected 3D points and triangle indices')
    if z.ndim != 1 or directions < 4 or not np.isfinite(z).all():
        raise ValueError('Need finite offsets and at least four angular samples')
    a = np.arange(directions) * (2 * np.pi / directions)
    rays = np.array([np.cos(a), np.sin(a)])
    radii = np.full((len(z), directions), np.nan)
    owners = np.full(radii.shape, -1, dtype=int)
    t = v[f]
    h = t[:, :, 2]
    lower, upper = h.min(1), h.max(1)
    for j, level in enumerate(z):
        ids = np.flatnonzero((lower <= level) & (upper > level))
        if not len(ids):
            continue
        tri = t[ids]
        below = tri[:, :, 2] <= level
        # A half-open convention keeps each shared horizontal edge on one side.
        rows, cols = np.where(below != np.roll(below, -1, axis=1))
        p, q = tri[rows, cols], tri[rows, (cols + 1) % 3]
        w = (level - p[:, 2]) / (q[:, 2] - p[:, 2])
        ends = p[:, :2] + (q[:, :2] - p[:, :2]) * w[:, None]
        start = ends[::2]
        edge = ends[1::2] - start
        # Solve r * ray = start + s * edge in the cutting plane.
        den = edge[:, 1:2] * rays[0] - edge[:, 0:1] * rays[1]
        nonzero = abs(den) > 1e-12 * np.linalg.norm(edge, axis=1)[:, None]
        den[~nonzero] = 1
        s = (start[:, 0:1] * rays[1] - start[:, 1:2] * rays[0]) / den
        r = (start[:, 0:1] * edge[:, 1:2] - start[:, 1:2] * edge[:, 0:1]) / den
        r[~nonzero | (s < -1e-8) | (s > 1 + 1e-8) | (r < 0)] = -np.inf
        best = np.argmax(r, axis=0)
        value = r[best, np.arange(directions)]
        hit = np.isfinite(value)
        radii[j, hit] = value[hit]
        owners[j, hit] = ids[best[hit]]
    return radii, owners


def envelope(radii, offsets):
    """Star-shaped section area and trapezoidal envelope integral.

    Missing angular coverage invalidates the integral. This quantity is an
    exterior estimate and cannot measure hidden tissue or plate thickness.
    """
    r, z = np.asarray(radii, dtype=float), np.asarray(offsets, dtype=float)
    if r.ndim != 2 or z.ndim != 1 or len(z) < 2 or len(r) != len(z) or r.shape[1] < 4:
        raise ValueError('Need a radial row for each of at least two stations')
    if not np.all(np.diff(z) > 0):
        raise ValueError('Offsets must increase')
    area = np.pi * np.mean(r * r, axis=1)
    return area, np.dot(np.diff(z), (area[1:] + area[:-1]) * .5)
