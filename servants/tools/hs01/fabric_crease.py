"""Fold control on the review garment. Form material stencils once in bind
space. At runtime use the local linear fits of the posed surface itself.
No dependence on triangle IDs, sequence, playback phase or view.
"""

from scipy.spatial.transform import Rotation
from pose_shapes import drivers, rotation
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
import numpy as np
from skin76 import smooth, norm

areas = dict(
    axilla=([-205, -28, 1283], [1, 0.59, 0.82], 26, 48),
    right_axilla=([201, -58, 1291], [1, 1, 1], 10, 30),
    belt=([-79, 111, 923], [1, 1, 1], 14, 31),
    knee=([-269, 46, 503], [1, 1, 0.75], 22, 49),
)


def patch(v, area, sigma, ridge, F):
    center, scale, inner, outer = areas[area]
    rel = v * 1000 - center
    dist = norm(rel * scale)
    ids = np.flatnonzero(dist < outer)
    total = np.flatnonzero(dist < outer + 3 * sigma)
    b = rel[total][None, :, :] - rel[ids][:, None, :]
    w = np.exp(-0.5 * (norm(b) / sigma) ** 2)
    if area == "axilla":
        e = np.concatenate([F[:, [i, (i + 1) % 3]] for i in range(3)])
        m = csr_matrix((np.ones(len(e)), e.T), shape=(len(v),) * 2)
        m = m[total][:, total]
        m = m + m.T
        r, c = m.nonzero()
        m.data = norm(rel[total[r]] - rel[total[c]])
        lengths = dijkstra(m, indices=np.searchsorted(total, ids), limit=4 * sigma)
        w = np.exp(-0.5 * (lengths / sigma) ** 2)
    X = np.concatenate([np.ones_like(b[:, :, :1]), b / sigma], axis=2)
    u = X.swapaxes(1, 2) * w[:, None, :]
    h = (
        np.linalg.inv(
            u @ X
            + np.diag([0, ridge, ridge, ridge])[None, :, :] * w.sum(1)[:, None, None]
        )[:, :1]
        @ u
    )
    return (
        ids,
        total,
        csr_matrix(h[:, 0, :]),
        smooth((outer - dist[ids]) / (outer - inner))[:, None],
    )


class Creases:
    def __init__(self, rig, v, triangles):
        self.rig = rig
        # Bind mm. The tucked axilla needs geodesic distance to keep its
        # opposing surfaces separate. Each support follows local topology.
        # Ease the inner stitch during combined chest turn and forward
        # reach. Transport a quarter-mm dab with the upper thorax.
        offset = (1000 * v - [-206, -12, 1290]) / [6, 15, 12]
        brush = np.maximum(0, 1 - norm(offset) ** 2) ** 2
        self.stitch = np.flatnonzero(brush)
        self.relief = -0.00025 * brush[self.stitch, None]
        self.patches = []
        for name, radius, ridge, gain in [
            ("axilla", 4, 0.01, 0.4),
            ("right_axilla", 3, 1e-7, 0.6),
            ("belt", 6, 0.02, 1),
            ("knee", 5, 0.02, 0.6),
        ]:
            ids, source, h, w = patch(v, name, radius, ridge, triangles)
            self.patches.append((name, ids, source, h, w * gain))

    def gains(self, a):
        chest = rotation(self.rig, a, 7)
        pelvis = rotation(self.rig, a, 1)
        twist = np.degrees(Rotation.from_matrix(pelvis.T @ chest).as_rotvec()[2])
        return dict(
            axilla=smooth((abs(twist) - 13) / 10),
            right_axilla=smooth((abs(twist) - 13) / 10),
            belt=smooth((drivers(self.rig, a, 69)[1] - 14) / 16),
            knee=smooth((drivers(self.rig, a, 72)[1] - 110) / 18),
        )

    def apply(self, v, a):
        gains = self.gains(a)
        for name, ids, source, h, w in self.patches:
            g = gains[name]
            if g > 0:
                v[ids] += g * w * (h @ v[source] - v[ids])
        if gains["axilla"]:
            chest, forward, _ = drivers(self.rig, a, 46)
            strength = gains["axilla"] * smooth((forward - 75) / 21)
            v[self.stitch] += strength * self.relief * chest[:, 0]
        return v
