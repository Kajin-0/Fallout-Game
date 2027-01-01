"""Estimate swing and twist between two tracked surface bands in degrees."""
import numpy as np


def _frame(bind, posed):
    a, b = (np.asarray(q, float) for q in (bind, posed))
    if a.shape != b.shape or a.ndim != 2 or a.shape[1] != 3 or len(a) < 3:
        raise ValueError("expected corresponding xyz points")
    if not np.isfinite([a, b]).all():
        raise ValueError("nonfinite samples")
    u, s, vt = np.linalg.svd((b - b.mean(0)).T @ (a - a.mean(0)))
    if s[1] <= s[0] * 1e-10:
        raise ValueError("band needs two independent directions")
    u[:, -1] *= np.sign(np.linalg.det(u @ vt))
    return u @ vt


def band_rotation(first, second, axis):
    """Return swing and signed twist of the second band relative to the first.

    Each band supplies a (bind, posed) pair with matching material samples.
    The axis is in bind space. Swing follows the shortest arc. Twist uses the
    right hand convention about that axis and wraps at 180 degrees. A fitted
    orientation summarizes the exterior, including its nonrigid distortion.
    """
    n = np.asarray(axis, float)
    if n.shape != (3,) or not np.isfinite(n).all() or np.linalg.norm(n) < 1e-12:
        raise ValueError("invalid longitudinal axis")
    n = n / np.linalg.norm(n)
    rel = _frame(*first).T @ _frame(*second)
    v = rel @ n
    c = np.clip(n @ v, -1, 1)
    if 1 + c < 1e-10:
        raise ValueError("twist is ambiguous for opposing axes")
    w = np.cross(n, v)
    k = np.cross(w, np.eye(3)).T
    twist = (np.eye(3) - k + k @ k / (1 + c)) @ rel
    sine = n @ (twist[[2, 0, 1], [1, 2, 0]] - twist[[1, 2, 0], [2, 0, 1]]) / 2
    cosine = (np.trace(twist) - 1) / 2
    return np.degrees([np.arctan2(np.linalg.norm(w), c), np.arctan2(sine, cosine)])
