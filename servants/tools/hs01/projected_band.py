"""Compare corresponding exterior samples at fixed camera origins, in input units."""
import numpy as np


def envelope(samples, cameras, count=72):
    """Directional support of each projected patch. Includes translation.

    Samples on a convex outline contribute. A hollow or an occlusion cannot
    be evaluated with this statistic alone. Supply the same material selection
    to both runs and measure point displacement separately.
    """
    v = np.asarray(samples, float)
    c = np.asarray(cameras, float)
    if v.ndim != 2 or v.shape[1] != 3 or len(v) == 0:
        raise ValueError("expected nonempty xyz points")
    if c.ndim != 3 or c.shape[1:] != (2, 3) or len(c) == 0:
        raise ValueError("expected orthographic camera rows")
    if not np.isfinite(v).all() or not np.allclose(c @ c.transpose(0, 2, 1), np.eye(2), atol=1e-6):
        raise ValueError("invalid points or camera basis")
    if not isinstance(count, int) or count < 4 or count % 2:
        raise ValueError("use an even number of support angles")
    theta = 2*np.pi/count*np.arange(count)
    rays = np.stack((np.cos(theta), np.sin(theta)))
    return np.max((v @ c.transpose(0, 2, 1)) @ rays, axis=1)


def segment_residual(reference, moved):
    """Rigid-fit RMS and peak correspondence errors after removing translation and rotation."""
    a, b = (np.asarray(x, dtype=float) for x in (reference, moved))
    if a.shape != b.shape or a.ndim != 2 or a.shape[1] != 3 or len(a) < 3:
        raise ValueError("need corresponding xyz points")
    if not np.isfinite([a, b]).all():
        raise ValueError("invalid points")
    a = a - a.mean(0)
    b = b - b.mean(0)
    u, _, v = np.linalg.svd(a.T @ b)
    u[:, -1] *= np.linalg.det(u @ v)
    error = np.linalg.norm(a @ (u @ v) - b, axis=1)
    return np.sqrt(np.mean(error**2)), error.max()
