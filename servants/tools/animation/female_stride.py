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
