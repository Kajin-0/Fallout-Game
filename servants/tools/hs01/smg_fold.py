"""Pose-dependent bend support for an articulated, layered surface."""

import numpy as np
from scipy.spatial.transform import Rotation

from skin76 import smooth


def unit(a):
    return a / np.maximum(np.linalg.norm(a), 1.0e-12)


def hinge(rest, posed, pivot, center, up, prox, dist, L):
    """Replace linearly blended hinge by tangent lines and a circular fillet.
    Compress the concave cloth roll before reaching the axis of curvature.
    """
    w = Rotation.from_matrix(dist.T @ prox).as_rotvec()
    phi = np.linalg.norm(w) * 0.5
    if phi < 0.12 or phi > 1.49:
        return posed
    x = unit(w)
    y = unit(np.cross(up, x))
    z = np.cross(x, y)
    basis = np.array([x, y, z])
    Q = dist @ Rotation.from_rotvec(w * 0.5).as_matrix() @ basis.T
    a, b, c = ((rest - pivot) @ basis.T).T
    # Curve the inner layers over a longer arc than the patella.
    rad = L / np.tan(phi)
    s = np.abs(c)
    angle = phi * np.clip(c / L, -1, 1)
    r = b + rad
    knee = np.minimum(0.045, rad * 0.55)
    inside = np.maximum(0, knee - r)
    adjust = inside - knee * 0.8 * (1 - np.exp(-inside / (knee * 0.8)))
    r = r + adjust * smooth((L + 0.149 - s) / 0.149)
    d = c - np.clip(c, -L, L)
    out = np.stack(
        [
            a,
            r * np.cos(angle) - rad / np.cos(phi) - d * np.sin(angle),
            r * np.sin(angle) + d * np.cos(angle),
        ],
        axis=1,
    )
    gain = smooth((L + 0.169 - s) / 0.090) * smooth((phi - 0.14) / 0.34)
    return posed + ((out @ Q.T + center) - posed) * gain[:, None]


class Sleeve:
    def __init__(self, g, v, body, w):
        self.g, self.v = g, v
        self.groups = []
        for j in [40, 72, 17, 49]:
            leg = j in [40, 72]
            r = g.points
            owner = w[body][:, j - 3 : j + 3].sum(1).A1
            use = body[
                (np.linalg.norm(v[body] - r[j], axis=1) < (0.449 if leg else 0.253))
                & (owner > 0.28)
            ]
            self.groups.append((j, use, unit(r[j - 3] - r[j + (2 if leg else 3)])))

    def apply(self, v, p, a, arms=False):
        out = v.copy()
        axis = a @ self.g.A.transpose(0, 2, 1)
        for j, idx, up in self.groups:
            leg = j in [40, 72]
            if not leg and not arms:
                continue
            out[idx] = hinge(
                self.v[idx],
                out[idx],
                self.g.points[j],
                p[j],
                up,
                axis[j - 1],
                axis[j],
                0.164 if leg else 0.082,
            )
        return out
