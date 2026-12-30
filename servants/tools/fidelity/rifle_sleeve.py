"""Body-only local shape preservation on marked Vault rifle poses.

Solve for the position of the original fabric with locally rotated bind
edges. The collar border, cuff, torso boundary and head stay constrained.
"""

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree


def proper(matrix):
    u, _, vt = np.linalg.svd(matrix)
    flip = np.linalg.det(u @ vt) < 0
    u[flip, :, 2] *= -1
    return u @ vt


class Patch:
    def __init__(self, q):
        v = q.v.astype(float)
        x, _, z = v.T
        active = (x < -0.012) & (z > 1.015) & (q.w[:, 8:11].sum(1) > 0.005)
        active |= (x < -0.025) & (z > 1.28)
        active[q.collar[q.mix[:, 0] > 0.9999999]] = False
        # Include one boundary ring in the edge constraints.
        faces = q.cloth.faces
        tri = faces[active[faces].any(1)]
        edges = np.sort(np.stack((tri, np.roll(tri, 1, axis=1)), 2).reshape(-1, 2), 1)
        ids = self.ids = np.unique(edges)
        pairs = cKDTree(v[ids]).query_pairs(0.0001, output_type="ndarray")
        edges = np.unique(np.vstack((edges, ids[pairs])), axis=0)
        edges = edges[active[edges].any(1)]
        i, j = np.searchsorted(ids, edges).T
        self.i, self.j = i, j
        self.base = v[ids[i]] - v[ids[j]]
        dist = np.linalg.norm(self.base, axis=1)
        w = self.w = np.clip((0.012 / np.maximum(dist, 0.0001)) ** 1.65, 0.28, 7)
        w[dist < 0.0001] = 100
        self.diff = coo_matrix(
            (np.r_[w, -w], (np.r_[i, j], np.tile(np.arange(len(i)), 2))), shape=(len(ids), len(i))
        ).tocsr()
        unit_edges = self.diff.sign()
        self.incidence = abs(self.diff)
        pin = np.full(len(ids), 0.003)
        # Keep the elbow fold near its skin anchor. Let the top of
        # the sleeve settle between that anchor and the collar.
        pin[q.w[ids, 9] > 0.80] = 0.042
        pin[(z[ids] < 1.25) & (q.w[ids, 10] > 0.2)] = 0.12
        pin[z[ids] < 1.16] = 0.85
        pin[z[ids] < 1.13] = 2.0
        # Taper toward the cap rather than cutting across the seam.
        edge = np.clip((x[ids] + 0.219) / 0.085, 0, 1)
        top = np.clip((z[ids] - 1.365) / 0.080, 0, 1)
        pin += 3.8 * (edge * top) ** 3
        # The collar blend alone can retain volume while leaving the
        # actual socket outside the sleeve. Anchor the outer cap to
        # the pre-collar skin, away from the rigid partition.
        shoulder = np.linalg.norm(v[ids] - q.home[9], axis=1)
        radial = np.clip((0.163 - shoulder) / 0.071, 0, 1)
        side = np.clip((-x[ids] - 0.171) / 0.060, 0, 1)
        self.cap = (radial * side * active[ids])[:, None]
        pin += 0.007 * self.cap[:, 0]
        pin[~active[ids]] = 1e6
        self.pin = pin[:, None]
        self.solve = splu((self.diff @ unit_edges.T + diags(pin)).tocsc()).solve
        self.active = active[ids]

    def fit(self, q, body, t):
        p = body[self.ids]
        skin = (q.matrices() @ q.bind)[:, :3, :3]
        blend = (q.w[self.ids] @ skin.reshape(20, 9)).reshape(-1, 3, 3)
        neck, falloff = q.rifle_collar()
        weight = np.zeros(len(q.v))
        weight[neck] = falloff[:, 0]
        blend += weight[self.ids, None, None] * (skin[3] - blend)
        target = p + self.cap * (q.skin()[self.ids] - p)
        preferred = proper(blend)
        R = preferred
        for it in range(7):
            delta = np.einsum("ijk,ik->ij", 0.5 * (R[self.i] + R[self.j]), self.base)
            u = self.solve(self.pin * target + self.diff @ delta)
            if it < 6:
                covariance = (u[self.i] - u[self.j])[:, :, None] * self.base[:, None, :]
                local = (self.incidence @ covariance.reshape(-1, 9)).reshape(-1, 3, 3)
                R = proper(local + 0.000015 * preferred)
        body[self.ids[self.active]] += t**0.33 * (u - p)[self.active]


def sleeve(q, body, t):
    if not hasattr(q, "_sleeve_patch"):
        q._sleeve_patch = Patch(q)
    q._sleeve_patch.fit(q, body, t)
