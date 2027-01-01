"""Checks for isolating a cervical surface response on a fixed carrier pose."""
import numpy as np


def isolate(active, neutral, links, *, atol=1e-10):
    """Validate unchanged controls outside links and measure surface motion.

    Evaluations contain material coordinates in a common world frame,
    joint centres, and joint bases. Results are in the input length unit.
    """
    v, p, a = (np.asarray(x, float) for x in active)
    w, q, b = (np.asarray(x, float) for x in neutral)
    if (v.ndim != 2 or v.shape[1:] != (3,) or not v.size or w.shape != v.shape
            or p.ndim != 2 or p.shape[1:] != (3,) or not p.size or q.shape != p.shape
            or a.shape != (len(p), 3, 3) or b.shape != a.shape):
        raise ValueError("need corresponding points and control transforms")
    if not all(np.isfinite(x).all() for x in (v, p, a, w, q, b)):
        raise ValueError("nonfinite pose")
    idx = np.asarray(links)
    if (idx.ndim != 1 or idx.dtype.kind not in "iu" or not 0 < idx.size < len(p)
            or np.min(idx) < 0 or np.max(idx) >= len(p)
            or np.unique(idx).size != idx.size or not 0 <= atol < np.inf):
        raise ValueError("invalid isolation set or tolerance")
    other = np.ones(len(p), bool)
    other[idx] = False
    centre = np.linalg.norm(p[other] - q[other], axis=1).max()
    axis = np.max(np.abs(a[other] - b[other]))
    if max(centre, axis) > atol:
        raise ValueError("unrelated controls changed")
    return np.linalg.norm(v - w, axis=1), centre, axis


def cubic_weights(gain):
    """Blend a carrier, three intermediate frames and one rigid endpoint."""
    u = np.asarray(gain, float)
    if not (np.isfinite(u).all() and np.all((u >= 0) & (u <= 1))):
        raise ValueError("weight outside unit interval")
    t = 1 - u
    return np.stack((t**4, 4*u*t**3, 6*u*u*t*t, 4*u**3*t, u**4), axis=-1)
