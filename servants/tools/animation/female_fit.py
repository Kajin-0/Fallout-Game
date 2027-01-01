"""Offline registration for one articulated performance against multiple views."""
import numpy as np


def triangulate(cameras, observations, confidence, prior, ridge, scale, iterations=4):
    """Robust signed least squares. Zero confidence excludes an occluded view."""
    p = np.asarray(cameras, dtype=float)
    q = np.asarray(observations, dtype=float)
    w = np.asarray(confidence, dtype=float)
    x0 = np.asarray(prior, dtype=float)
    if (p.shape != (len(q), 2, 3) or q.shape != (len(q), 2) or
            w.shape != (len(q),) or x0.shape != (3,) or
            not all(np.isfinite(t).all() for t in (p, q, w, x0)) or
            np.any(w < 0) or ridge <= 0 or scale <= 0 or iterations < 1):
        raise ValueError('Invalid observations')
    x = x0
    for _ in range(iterations):
        err = p @ x - q
        gain = w / np.sqrt(1 + np.sum(err * err, axis=1) / scale**2)
        a = (p * gain[:, None, None]).reshape(-1, 3).T
        x = np.linalg.solve(a @ p.reshape(-1, 3) + ridge * np.eye(3),
                            a @ q.ravel() + ridge * x0)
    return x


def rigid_jacobian(v):
    """Derivative of world offsets under an incremental rotation vector."""
    v = np.asarray(v, dtype=float)
    x, y, z = np.moveaxis(v, -1, 0)
    zero = np.zeros_like(x)
    return np.stack((zero, z, -y, -z, zero, x, y, -x, zero),
                    axis=-1).reshape(v.shape + (3,))


def step(jacobian, residual, sigma, limit):
    """Solve one damped step with bounded influence per signed residual."""
    if not (sigma > 0 and limit > 0 and np.isfinite(residual).all()
            and np.isfinite(jacobian).all()):
        raise ValueError('Invalid fit')
    w = 1 / np.sqrt(1 + np.square(residual / limit))
    a = jacobian.T * w
    return np.linalg.solve(a @ jacobian + sigma * np.eye(a.shape[0]), -a @ residual)
