"""Offline measurements for registered triangulated characters. Same units throughout."""
import numpy as np


def rigid(source, live):
    """Least-squares proper rotation from surface correspondences, plus RMS drift."""
    a, b = (np.asarray(v, dtype=float) for v in (source, live))
    if a.shape != b.shape or a.ndim != 2 or a.shape[1] != 3 or len(a) < 3:
        raise ValueError("Expected corresponding 3D clouds")
    x, y = a.mean(0), b.mean(0)
    u, s, vt = np.linalg.svd((a - x).T @ (b - y))
    if s[1] <= np.finfo(float).eps * s[0]:
        raise ValueError("Collinear or coincident patch")
    u[:, -1] *= np.sign(np.linalg.det(u @ vt))
    rot = (u @ vt).T
    t = y - rot @ x
    err = np.linalg.norm(a @ rot.T + t - b, axis=1)
    return rot, t, np.sqrt(np.mean(err**2))


def articulation(parent, child, anchor, cutoff=.13):
    """Functional center from time-matched segment fits.

    Unobserved directions (e.g. along a perfect hinge) retain the anchor.
    Return the resolution projector so a caller can flag a weak coordinate.
    """
    if not 0 < cutoff < 1 or not parent or len(parent) != len(child):
        raise ValueError("Need matched tracks and a relative singular-value threshold")
    a = np.vstack([p[0] - q[0] for p, q in zip(parent, child)])
    b = np.concatenate([q[1] - p[1] for p, q in zip(parent, child)])
    u, s, vt = np.linalg.svd(a, full_matrices=False)
    use = s > max(cutoff * s[0], 1e-8)
    basis = vt[use]
    x = anchor + basis.T @ ((u[:, use].T @ (b - a @ anchor)) / s[use])
    rms = np.sqrt(np.mean(np.sum((a @ x - b).reshape(-1, 3)**2, axis=1)))
    return x, basis.T @ basis, rms


def periodic(samples):
    """Forward step and centered second difference, including last-to-first."""
    v = np.asarray(samples, dtype=float)
    if len(v) < 3 or not np.all(np.isfinite(v)):
        raise ValueError("Expected a finite cycle without a repeated endpoint")
    d = np.roll(v, -1, axis=0) - v
    return d, d - np.roll(d, 1, axis=0)


def envelope(points, side, percentile=99):
    """One-sided outer, forward and rear supports of a tracked surface cohort."""
    p = np.asarray(points, dtype=float)
    if side not in (-1, 1) or not 50 < percentile <= 100 or not len(p):
        raise ValueError("Invalid support request")
    return np.percentile(np.column_stack((side*p[:, 0], p[:, 1], -p[:, 1])),
                         percentile, axis=0)
