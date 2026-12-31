"""Offline validation for matched private outfit reviews. No runtime hooks."""

import numpy as np


def verify_pair(source, fitted, socket, tol=5e-6):
    """Require immutable presentation and rigid attachment except for arm IK."""
    m, r = source
    n, s = fitted
    for key in ("event", "ms", "ground", "elevation", "hands"):
        if r.get(key) != s.get(key):
            raise ValueError("Changed " + key)
    if m.shape != (20, 4, 4) or n.shape != m.shape or not np.isfinite(n).all():
        raise ValueError("Unexpected rig")
    fixed = [0, 1, 2, 3, 4, *range(12, 20)]
    if not np.array_equal(m[fixed], n[fixed]):
        raise ValueError("Changed protected transform")
    for joint in (6, 7, 9, 10, 11):
        def length(pose):
            return np.linalg.norm(pose[joint, :3, 3] - pose[joint - 1, :3, 3])

        if abs(length(m) - length(n)) > tol:
            raise ValueError("Changed arm length")
    if (r["prop"] is None) != (s["prop"] is None):
        raise ValueError("Changed visibility")
    if s["prop"] is None:
        return
    transform = np.asarray(s["prop"], dtype=float)
    g = transform[3:].reshape(3, 3)
    if not np.allclose(g.T @ g, np.eye(3), atol=tol, rtol=0) or np.linalg.det(g) < 0:
        raise ValueError("Non-rigid prop")
    if not np.allclose(
        transform[:3] + g @ socket, s["points"]["muzzle"], rtol=0, atol=tol
    ):
        raise ValueError("Muzzle mismatch")
    if "fitted" in s:
        for k, surface in zip((7, 11), s["fitted"], strict=True):
            if surface is None:
                continue
            wrist = np.asarray(surface)[16:32].mean(axis=0)
            if not np.allclose(transform[:3] + g @ wrist, n[k, :3, 3], atol=tol, rtol=0):
                raise ValueError("Detached hand")
