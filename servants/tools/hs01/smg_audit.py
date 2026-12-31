"""Comparative contact and tracking evidence. Geometry is sampled in metres."""

import numpy as np
from scipy.spatial.transform import Rotation


def hinge_miss(p, axes, x, goal, side):
    """Radial gap for a sweep of the knee with other channels held.
    Freeze hip centre and twist. Ignore coupled restrictions (optimistic).
    Sample axis rotation rather than assuming that 137 control degrees
    is the geometric bend after native retie.
    """
    knee = 40 + side * 32
    v = p[knee] - p[knee - 3]
    w = p[knee + 2] - p[knee]
    axis = axes[knee, :, 0]
    theta = np.radians(x[35 + 37 * side] - np.linspace(0, 137, 275))
    sweep = v + Rotation.from_rotvec(axis * theta[:, None]).apply(w)
    length = np.linalg.norm(sweep, axis=1)
    # Bound an unsampled minimum by arc length at 1/4 degree.
    eps = np.radians(0.25) * np.linalg.norm(w)
    target = np.linalg.norm(goal - p[knee - 3])
    return max(0.0, length.min() - eps - target, target - length.max() - eps)


def stance_delta(p0, p1, t0, t1, foot):
    """Horizontal change in ankle tracking residual. Excludes root locomotion."""
    j = 42 + 32 * foot
    return 1000 * np.linalg.norm((p1[j] - p0[j] - t1 + t0)[:2])


def registration(before, after):
    for key in ["ms", "names", "el", "rest", "socket", "count", "held"]:
        np.testing.assert_array_equal(before[key], after[key], err_msg=key)
    for i in [17, 20, 40, 42, 49, 52, 72, 74]:
        start = i - (2 if i in [42, 74] else 3)
        a, b = [
            np.linalg.norm(t["p"][:, i] - t["p"][:, start], axis=-1)
            for t in [before, after]
        ]
        # Preserve each inter-bone length, not the straight chord across
        # off-axis twist joints in a native retie.
        if not np.isfinite(a + b).all():
            raise ValueError("nonfinite position")
        for j in range(start, i):
            l = [
                np.linalg.norm(np.diff(t["p"][:, j : j + 2], axis=1), axis=2)
                for t in [before, after]
            ]
            np.testing.assert_allclose(*l, rtol=0, atol=1.0e-8)
