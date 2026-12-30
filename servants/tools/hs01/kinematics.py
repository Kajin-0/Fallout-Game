"""Right-handed rigid FK in metres. No attachment to any surface.

Rotation matrices act on column vectors. Each animated delta follows the
fixed parent-to-child frame. Twists turn about local +Y. Hinge X follows
the measured standing plane, not the normal of a camera image.
"""

import numpy as np
from scipy.spatial.transform import Rotation

SIDES = (("R", 1), ("L", -1))
FINGERS = ("index", "middle", "ring", "little")


def unit(v):
    length = np.linalg.norm(v)
    if length < 1e-10:
        raise ValueError("Degenerate landmark frame")
    return v / length


def basis(y, x):
    y = unit(y)
    z = unit(np.cross(x, y))
    return np.column_stack([np.cross(y, z), y, z])


def vecrot(x=0, y=0, z=0):
    e = np.stack(np.broadcast_arrays(x, y, z), -1)
    return Rotation.from_rotvec(np.radians(e.reshape(-1, 3))).as_matrix().reshape(e.shape[:-1] + (3, 3))


def transpose(x):
    return x.swapaxes(-1, -2)


def apply(M, p):
    return (M @ p[..., None])[..., 0]


class Skeleton:
    def __init__(self, nodes):
        self.nodes = nodes
        self.index = {n.name: i for i, n in enumerate(nodes)}
        if len(nodes) != 76 or len(self.index) != len(nodes):
            raise ValueError("Expected 76 distinct frames")
        self.parent = np.array([self.index[n.parent] if n.parent else -1 for n in nodes])
        if self.parent[0] != -1 or any(k < 0 or k >= j for j, k in enumerate(self.parent) if j):
            raise ValueError("Not a tree")
        self.points = p = np.array([n.point for n in nodes], float)
        self.end = {i: n.tip for i, n in enumerate(nodes) if n.tip is not None}
        self.neutral = {}
        self.A = a = np.tile(np.eye(3), (len(nodes), 1, 1))
        for j, n in enumerate(nodes):
            if n.family in ("base", "spine", "neck"):
                a[j] = basis(np.array([0, 0, 1]), [-1, 0, 0])
        for side, s in SIDES:

            def ix(name):
                return self.index[name + "." + side]

            def at(name):
                return p[ix(name)]

            for k, h in [("clavicle", "scapula"), ("scapula", "upperArm")]:
                a[ix(k)] = basis(at(h) - at(k), [0, 0, 1])
            for k, h, w, channel, sign in [
                ("upperArm", "forearm", "wrist", "elbow", 1),
                ("thigh", "shin", "ankle", "knee", -1),
            ]:
                u = unit(at(h) - at(k))
                v = unit(at(w) - at(h))
                x = unit(np.cross(u, v)) * sign
                if x[0] < 0:
                    raise ValueError("Incorrect hinge sign")
                self.neutral[channel + "." + side] = np.degrees(np.arccos(np.clip(u @ v, -1, 1)))
                # Resolve the measured direction as components in a tangent
                # plane at the downward pole. Flexion and outward swing.
                angle = np.degrees(np.arccos(np.clip(-u[2], -1, 1)))
                f, b = unit(np.array([u[1], u[0] * s])) * angle
                prefix = "shoulder" if k == "upperArm" else "hip"
                self.neutral[prefix + "Flex." + side] = f
                self.neutral[prefix + "Out." + side] = b
                a[ix(k) : ix(h)] = basis(u, x)
                a[ix(h) : ix(w)] = basis(v, x)
            a[ix("wrist")] = basis(at("palm") - at("wrist"), [1, 0, 0])
            a[ix("palm")] = a[ix("wrist")]
            for finger in (*FINGERS, "thumb"):
                joints = ("CMC", "MCP", "IP") if finger == "thumb" else ("MCP", "PIP", "DIP")
                for t, joint in enumerate(joints):
                    i = ix(finger + joint)
                    distal = p[i + 1] if t < 2 else self.end[i]
                    a[i] = basis(distal - p[i], [1, 0, 0])
            a[ix("ankle")] = basis(at("toe") - at("ankle"), [1, 0, 0])
            a[ix("toe")] = basis(self.end[ix("toe")] - at("toe"), [1, 0, 0])
        self.local = a.copy()
        self.offset = p.copy()
        self.local[1:] = transpose(a[self.parent[1:]]) @ a[1:]
        self.offset[1:] = apply(transpose(a[self.parent[1:]]), p[1:] - p[self.parent[1:]])
        self.tips = {j: a[j].T @ (t - p[j]) for j, t in self.end.items()}
        if not np.isfinite(self.offset).all() or np.linalg.det(a).min() < 0.999999:
            raise ValueError("Invalid frame")

    def _forward(self, delta, translation):
        # Internal kernel. A public motion must first pass the complete control policy.
        n = len(delta)
        positions = np.empty((n, len(self.nodes), 3))
        axes = np.empty_like(delta)
        for j, parent in enumerate(self.parent):
            if not j:
                positions[:, j] = translation + self.offset[0]
                axes[:, j] = self.local[0] @ delta[:, 0]
            else:
                positions[:, j] = positions[:, parent] + apply(axes[:, parent], self.offset[j])
                axes[:, j] = axes[:, parent] @ self.local[j] @ delta[:, j]
        return positions, axes

    def endpoints(self, p, axes):
        return {i: p[..., i, :] + apply(axes[..., i, :, :], t) for i, t in self.tips.items()}

    def neutral_test(self):
        p, a = self._forward(np.tile(np.eye(3), (1, len(self.nodes), 1, 1)), np.zeros((1, 3)))
        np.testing.assert_allclose(p[0], self.points, atol=1e-12)
        np.testing.assert_allclose(a[0], self.A, atol=1e-12)
        return float(abs(p[0] - self.points).max())
