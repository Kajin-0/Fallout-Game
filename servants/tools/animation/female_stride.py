"""Offline actor-space checks for registered motion. No runtime interpolation."""
import numpy as np
from female_posture import unit


def register(previous, original, record, pages, replay, delta):
    from female_posture import register as checked
    from vault_female import require
    item, path = checked(previous, original, record, pages, replay, delta)
    stem = '/issue-vf04-r03-'
    require(item['src'].count(stem) == 1, 'Unexpected page namespace')
    item['src'] = item['src'].replace(stem, '/issue-vf04-r04-')
    return item, path


def steps(points, advance, loop=False):
    """Changes in one ground coordinate system with per-interval root travel."""
    a = np.asarray(points, float)
    if a.ndim != 2 or len(a) < 2 or not np.isfinite(a).all():
        raise ValueError('Incomplete track')
    delta = np.diff(a, axis=0, append=a[:1]) if loop else np.diff(a, axis=0)
    travel = np.asarray(advance, float)
    if travel.shape not in (delta.shape, a.shape[1:]) or not np.isfinite(travel).all():
        raise ValueError('Expected root displacement for every interval')
    return delta + travel


def hinge(upper, lower, target, pole, minimum=0.0):
    """Resolve two fixed lengths. Return the reachable wrist and target residual.

    The guide is relative to the shoulder, in the same coordinates as the goal.
    A minimum bend keeps a loaded arm away from the singularity at full reach.
    """
    if not (upper > 0 and lower > 0 and 0 <= minimum < np.pi and
            np.isfinite(upper + lower)):
        raise ValueError('Invalid limb')
    target = np.asarray(target, float)
    pole = np.asarray(pole, float)
    if target.shape != (3,) or pole.shape != (3,):
        raise ValueError('Expected two 3D vectors')
    n = unit(target)
    b = unit(pole - n * (n @ pole))
    reach = np.sqrt(upper**2 + lower**2 + 2 * upper * lower * np.cos(minimum))
    length = np.clip(np.linalg.norm(target), max(1e-10, abs(upper - lower)), reach)
    h = (upper**2 - lower**2 + length**2) / (2 * length)
    elbow = n * h + b * np.sqrt(max(0, upper**2 - h**2))
    return elbow, length * n, target - length * n


def smooth_track(obs, weight, stiffness, cyclic=False):
    """Weighted curvature penalty at the original keys, optionally periodic."""
    x, w = np.asarray(obs, float), np.asarray(weight, float)
    if x.ndim not in (1, 2) or w.shape != (len(x),) or not np.isfinite(x).all():
        raise ValueError('Invalid samples')
    if not np.isfinite(w).all() or np.any(w <= 0) or not 0 <= stiffness < np.inf:
        raise ValueError('Invalid penalty')
    a = np.eye(len(x))
    d = np.roll(a, 1, 0) - 2*a + np.roll(a, -1, 0)
    if not cyclic:
        d = d[1:-1]
    return np.linalg.solve(np.diag(w) + stiffness * d.T @ d, np.diag(w) @ x)


def elbow_plane(shoulder, elbow, wrist, minimum_sine=0.):
    """Return reach, flexion and the elbow pole, or None near extension.

    A pole is the unit rejection of shoulder-to-elbow from shoulder-to-wrist.
    Its direction is indeterminate when all three points lie on a line.
    """
    points = np.asarray([shoulder, elbow, wrist], float)
    if points.shape != (3, 3) or not 0 <= minimum_sine <= 1:
        raise ValueError('Expected one arm and a valid sine threshold')
    upper, lower = unit(np.diff(points, axis=0))
    axis = points[2] - points[0]
    length = np.linalg.norm(axis)
    angle = np.degrees(np.arctan2(np.linalg.norm(np.cross(upper, lower)), upper @ lower))
    if length < 1e-9:
        return length, angle, None
    n = axis / length
    pole = upper - n * (n @ upper)
    if np.linalg.norm(pole) <= max(minimum_sine, 1e-9):
        return length, angle, None
    return length, angle, unit(pole)


def edge_ratios(bind, deformed, edges, region, minimum_length=0.):
    """Compare a fixed list of directed edges on the starting vertex's side.

    Keep crossings of the region boundary. Reuse indices and thresholds for
    both versions, even if a posed edge has collapsed to a point.
    """
    x, y = np.asarray(bind, float), np.asarray(deformed, float)
    e, mask = np.asarray(edges), np.asarray(region)
    if (x.ndim != 2 or x.shape[1] != 3 or y.shape != x.shape
            or mask.dtype != bool or mask.shape != (len(x),)
            or e.dtype.kind not in 'iu' or e.ndim != 2 or e.shape[1] != 2
            or not len(e) or e.min() < 0 or e.max() >= len(x)
            or not 0 <= minimum_length < np.inf):
        raise ValueError('Invalid topology or mask')
    a, b = e[mask[e[:, 0]]].T
    length = np.linalg.norm(x[a] - x[b], axis=1)
    keep = length > minimum_length
    if not keep.any() or not np.isfinite(length).all():
        raise ValueError('No reliable bind lengths')
    ratio = np.linalg.norm(y[a[keep]] - y[b[keep]], axis=1) / length[keep]
    if not np.isfinite(ratio).all():
        raise ValueError('Invalid posed lengths')
    return ratio
