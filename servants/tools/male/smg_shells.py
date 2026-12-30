"""Review mesh primitives. Each sealed layer has its own bevels and pigment.

Drawing axes are right, down and toward the viewer. No image planes or
view-dependent polygons are needed. Only the offline builder uses earcut.
"""

import numpy as np


def unit(v):
    return v / np.maximum(1.0e-12, np.linalg.norm(v, axis=-1, keepdims=True))


class Shells:
    def __init__(self):
        self.v = []
        self.f = []
        self.c = []
        self.count = 0

    def rings(self, sections, color, axis=2):
        import mapbox_earcut as ear

        points = np.array(sections, float)
        k, n, _ = points.shape
        offset = self.count
        end = np.arange(n)
        for i in range(k - 1):
            a = offset + end + i * n
            b = np.roll(a, -1)
            self.f.extend([np.c_[a, b, b + n], np.c_[a, b + n, a + n]])
            self.c.extend([color] * (2 * n))
        for i in [0, k - 1]:
            outline = np.delete(points[i], axis, axis=1)
            tris = (
                ear.triangulate_float64(np.ascontiguousarray(outline), np.array([n], np.uint32))
                .reshape(-1, 3)
                .astype("i")
            )
            # Orient the end cap using the polygon's area vector.
            area = np.sum(np.cross(points[i], np.roll(points[i], -1, axis=0)), axis=0)
            if (area[axis] * (-1 if axis == 1 else 1) > 0) == (i == 0):
                tris = tris[:, ::-1]
            self.f.append(tris + offset + i * n)
            self.c.extend([color] * len(tris))
        self.v.append(points.reshape(-1, 3))
        self.count += n * k

    def emboss(self, outline, near, far, color, edge=2, axis=2):
        p = np.asarray(outline, float)
        u = unit(np.roll(p, -1, axis=0) - p)
        v = np.roll(u, 1, axis=0)
        s = np.sign(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - p[:, 1] * np.roll(p[:, 0], -1)))
        b = (u + v)[:, ::-1] * [-s, s] / np.maximum(0.45, 1 + (u * v).sum(1))[:, None]
        edge = min(abs(near - far) * 0.44, edge)
        rows = (
            [
                (near, edge),
                (near + 0.3 * edge, 0.34 * edge),
                (near + edge, 0),
                (far - edge, 0),
                (far - 0.3 * edge, 0.34 * edge),
                (far, edge),
            ]
            if edge
            else [(near, 0), (far, 0)]
        )
        self.rings([np.insert(p + b * d, axis, t, axis=1) for t, d in rows], color, axis)

    def lathe(self, center, profile, axis, color, sides=20):
        theta = np.arange(sides) * (2 * np.pi / sides)
        xy = np.stack([np.cos(theta), np.sin(theta)], axis=1)
        self.rings([np.insert(r * xy + center, axis, z, axis=1) for z, r in profile], color, axis)

    def sweep(self, control, radius, color, sides=12):
        pts = np.array(control, float)
        tangents = unit(np.gradient(pts, axis=0))
        a = np.eye(3)[np.argmin(abs(tangents[0]))]
        o = int(np.argmax(abs(tangents[0])))
        theta = np.arange(sides) * (2 * np.pi / sides)
        rings = []
        for p, t in zip(pts, tangents):
            a = unit(a - t * (a @ t))
            b = np.cross(t, a)
            rings.append(p + radius * (np.cos(theta)[:, None] * a + np.sin(theta)[:, None] * b))
        self.rings(rings, color, o)

    def mesh(self):
        v = np.vstack(self.v)
        f = np.vstack(self.f).astype("i")
        c = np.array(self.c, "B")
        assert len(c) == len(f)
        return v, f, c
