"""Private review baker for the lowered R03 shot. No runtime selector.

Supply the P05.7 matrices and metadata to setpose, then bake each returned
pair using LoweredVaultFire. Keys and timing stay in the original order.
"""

import numpy as np
from scipy.sparse import csr_matrix, diags, eye
from scipy.sparse.linalg import splu
from rig import rot
from vault_rifle_arc import phase, place
from vault_fire_review import limb, VaultFireReview
import hands


def setpose(q, a, i, pair):
    if q.name != "Vault" or len(q.zero) != 20:
        raise ValueError("Expected Vault R16")

    m, r = pair
    k = phase(a, i)
    hi = a.endswith("High")
    if k < 0:
        return pair
    m = m.astype(float).copy()
    r = place(a, i, r)
    p = m[:, :3, 3]
    o = np.array(r["prop"][:3])
    g = np.array(r["prop"][3:]).reshape(3, 3)

    def pivot(j, mat, children):
        m[j, :3, :3] = mat @ q.zero[j, :3, :3]
        for h in children:
            p[h] = p[j] + mat @ (q.home[h] - q.home[j])

    # Aim 01..04, discharge, kick, early and late recovery.
    yaw = [-29, -31, -33, -34, -34, -35, -34, -34][k]
    lean = [-3, -2, 0, 1, 4, 6, 3, 2][k]
    pivot(1, rot(lean, 0, yaw), [2, 4, 8])
    pivot(2, rot(0, 0, -18), [3])
    pivot(3, rot(-2.1 if hi else -4, 0, [-4, -2, 0, 1, 1.35, 1.35, 1.35, 1.35][k]), [])
    pivot(4, rot(lean, 3, yaw + 6), [5])
    az = [-6, -9, -13, -15, -15, -16, -16, -15][k]
    close = not hi and k >= 3
    pivot(8, rot(lean, -6, yaw + az - 1.5 * close), [9])
    # Keep the stock wrap and final support contact through every recoil.
    # Seat the support hand along the wood during raise.
    h = [47.939, -22.6, 133.472, -37.84, 1.018, 5.42]
    l = [
        -84.356,
        [355, 332, 317, 313, 313, 313, 313, 313][k],
        50.971,
        -93.297,
        -78.722,
        10.614,
    ]
    kind = ["stock-", "under-"]
    points = r["points"]
    for j, w, shape in [(5, h, kind[0]), (9, l, kind[1])]:
        wrist = o + g @ (np.array(w[:3]) * 0.001)
        H = g @ rot(*w[3:])
        if j == 5:
            pole = (
                [[0.41, -0.045, 1.19], [0.42, -0.137, 1.17]][k]
                if k < 2
                else [0.404, -0.213, 1.16]
            )
            tw = 5
            roll = 20
        else:
            pole = [
                [-0.34, 0.096, 1.06],
                [-0.312, 0.205, 1.074],
                [-0.265, 0.342, 1.095],
                [-0.224, 0.40, 1.11],
                [-0.214, 0.398, 1.1],
                [-0.224, 0.428, 1.113],
                [-0.227, 0.422, 1.105],
                [-0.227, 0.414, 1.108],
            ][k]
            if close:
                pole[1] += 0.022
            tw = [8, 14, 22, 26, 28, 32, 29, 26][k] + close
            roll = -55
        limb(q, m, j, wrist, H, np.array(pole), tw, roll - tw, shape)
        points["handA" if j == 5 else "handB"] = wrist.tolist()
        points["elbow" + str(j)] = p[j + 1].tolist()
        points["palm" + str(j)] = (
            wrist - (1 if j == 5 else -1) * H[:, 0] * 0.046
        ).tolist()
        verts, _, _, groups = hands.geometry("Vault", 1 if j == 5 else -1, shape)
        points["thumb" + str(j)] = (
            wrist + H @ verts[groups == 5][-10:].mean(0)
        ).tolist()
    points["head"] = (
        p[3] + m[3, :3, :3] @ q.zero[3, :3, :3].T @ np.array([0.0, 0.03, 0.112])
    ).tolist()
    return m, dict(r, points=points, hands=kind, review_fire=1.0)


class LoweredVaultFire(VaultFireReview):
    # Ease displacement gradients in the two shoulder patches next to the
    # rigid neck. Freeze the face partition and the actual attachment seam.
    # This operator uses only rest topology, independent of contact tests.
    def __init__(self, masters, name):
        if name != "Vault":
            raise ValueError("Expected Vault R16")
        super().__init__(masters, name)
        self.init_ease(140)

    def init_ease(self, beta):
        b = self.source.v.astype("d")
        e = self.faces
        x, y, z = b.T
        # Restrict to the two garment shoulders, below the rigid neck insert.
        falloff = np.minimum(
            1.0,
            np.maximum(
                0.0,
                1
                - ((abs(x) - 0.194) / 0.126) ** 2
                - ((y + 0.062) / 0.191) ** 2
                - ((z - 1.482) / 0.121) ** 2,
            )
            * 1.55,
        )
        falloff[self.source.head] = 0
        falloff[self.source.body[self.collar[self.mix.ravel() > 0.998]]] = 0
        i = e.ravel()
        j = np.roll(e, 1, axis=1).ravel()
        loc = falloff[i] > 0
        i, j = i[loc], j[loc]
        w = 1 / np.maximum(0.003, np.linalg.norm(b[i] - b[j], axis=1)) ** 1.42
        adj = csr_matrix((w, (i, j)), shape=(len(b), len(b)))
        op = diags(beta * falloff**2 / np.maximum(adj.sum(axis=1).A1, 1)) @ adj
        sel = np.flatnonzero(falloff > 0)
        A = diags(1.0 + op.sum(axis=1).A1) - op
        self.factor = splu(A[sel][:, sel].tocsc())
        self.force = eye(len(b), format="csr")[sel] - A[sel]
        self.sel = sel

    def deform(self):
        v = super().deform()
        if not self.finish:
            return v
        b = self.source.v
        delta = self.factor.solve(self.force @ (v - b @ self.d[1].T))
        delta *= np.minimum(
            1.0, 0.043 / np.maximum(1e-8, np.linalg.norm(delta, axis=1, keepdims=True))
        )
        v[self.sel] += delta * self.finish
        return v
