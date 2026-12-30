"""Rigid head direction in the registered standing frame.

The head has no separate eye controllers. Provide the two landmark positions
measured on the standing render, in metres, ordered actor right then left.
The normal to this line in the horizontal plane defines the neutral forward
proxy. A target is a 3D point in actor space, independent of rendering.
"""

import numpy as np
from rig_lock import rotation


def normalize(v):
    scale = np.linalg.norm(v)
    if not np.isfinite(scale) or scale < 1e-9:
        raise ValueError("Degenerate direction")
    return v / scale


def frame(direction):
    forward = normalize(direction)
    right = normalize(np.cross(forward, [0, 0, 1]))
    return np.stack((right, forward, np.cross(right, forward)), axis=1)


def angles(v):
    x, y, z = normalize(v)
    return np.degrees([np.arctan2(-x, y), np.arctan2(z, np.hypot(x, y))])


def difference(a, b):
    return (angles(a) - angles(b) + 180) % 360 - 180


class Sight:
    def __init__(self, standing, eyes, target):
        self.eyes = np.asarray(eyes, float)
        self.target = np.asarray(target, float)
        if self.eyes.shape != (2, 3) or self.target.shape != (3,):
            raise ValueError("Expected two eye landmarks and one target")
        self.midpoint = self.eyes.mean(0)
        lateral = self.eyes[0] - self.eyes[1]
        self.neutral = frame(np.cross([0, 0, 1], lateral))
        self.pivot = standing[3, :3, 3].copy()
        self.axes = standing[3, :3, :3].copy()
        if self.neutral[1, 1] < 0.9 or (self.target - self.midpoint)[1] <= 0:
            raise ValueError("Check landmark order and heading")

    def rays(self, m):
        delta = rotation(m[3, :3, :3] @ self.axes.T)
        origin = m[3, :3, 3] + delta @ (self.midpoint - self.pivot)
        return origin, delta @ self.neutral[:, 1], normalize(self.target - origin)

    def error(self, m):
        _, proxy, goal = self.rays(m)
        return difference(proxy, goal)

    def check(self, m, tolerance):
        error = self.error(m)
        if not np.isfinite(error).all() or not np.all(np.abs(error) <= tolerance):
            raise ValueError(("Outside target envelope", error))
