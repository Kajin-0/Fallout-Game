"""Isolated grip study for the registered heavy actions.

The take provides private hand surfaces, expressed in rigid prop space.
This keeps the render, occlusion and emission passes on the same controls.
No mesh, registration data or live actor routing is supplied here.
"""

import hands
import numpy as np
from pauldron import ShellRig
from rig import align, rot


def arm(pose, side, wrist, pole, basis):
    """Transport the existing sleeve rotations through a two-link bend."""
    if side not in (5, 9):
        raise ValueError("Not an arm")
    a, b, c = pose[side : side + 3, :3, 3].copy()
    x = np.linalg.norm(a - b)
    y = np.linalg.norm(c - b)
    d = np.linalg.norm(wrist - a)
    if not abs(x - y) < d < x + y:
        raise ValueError("Reposition the attachment before posing the arm")
    line = (wrist - a) / d
    away = pole - a
    bend = away - (away @ line) * line
    if np.linalg.norm(bend) < 1.0e-6:
        raise ValueError("Indeterminate bend")
    h = (x * x - y * y + d * d) / (2 * d)
    middle = a + h * line + np.sqrt(max(0.0, x * x - h * h)) * hands.axis(bend)
    for k, src, dst in [(side, b - a, middle - a), (side + 1, c - b, wrist - middle)]:
        pose[k, :3, :3] = align(src, dst) @ pose[k, :3, :3]
    pose[side + 1, :3, 3] = middle
    pose[side + 2, :3, 3] = wrist
    pose[side + 2, :3, :3] = basis
    return middle


def section(points, radii, direction, count):
    """Sweep elliptical cross sections on an existing hand's ring topology."""
    up = np.asarray(direction, float)
    angle = np.arange(count) * 2 * np.pi / count
    result = []
    for pt, d, (rx, ry) in zip(points, np.gradient(points, axis=0), radii, strict=True):
        if np.linalg.norm(d) < 1.0e-8 or min(rx, ry) <= 0:
            raise ValueError("Invalid grip section")
        tangent = hands.axis(d)
        up = hands.plane(up, tangent)
        across = np.cross(tangent, up)
        result.append(
            pt + np.cos(angle)[:, None] * rx * up + np.sin(angle)[:, None] * ry * across
        )
    return np.vstack(result)


class GripStudy(ShellRig):
    def restore(self, key, index, m, row):
        super().restore(key, index, m, row)
        self.held = {}
        if "grasp" not in row:
            return
        if not key.startswith("heavy/") or self.prop is None:
            raise ValueError("Only a visible heavy take can supply grips")
        _, origin, frame = self.prop
        for j, data in zip((5, 9), row["grasp"], strict=True):
            if data is None:
                continue
            ref, tri, colors, group = hands.geometry(
                self.name, 1 if j == 5 else -1, self.shapes[j]
            )
            xyz = np.asarray(data, dtype=float)
            if xyz.shape != ref.shape or not np.isfinite(xyz).all():
                raise ValueError("Unexpected hand topology")
            h = xyz @ frame.T + origin
            if np.linalg.norm(h[16:32].mean(axis=0) - self.p[j + 2]) > 0.0001:
                raise ValueError("Grip does not meet wrist")
            self.held[j] = (h, tri, colors, group)

    def review_hand(self, j):
        return self.held.get(j)


def wrist_basis(orientation, neutral):
    return orientation @ rot(90) @ neutral
