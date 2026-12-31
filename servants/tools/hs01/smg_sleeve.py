"""Local material frame correction on the anatomical left upper sleeve only."""

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation

from skin76 import smooth


def length(v):
    return np.linalg.norm(v, axis=-1)


class Upper:
    def __init__(self, q):
        v = q.v
        self.g = q.g
        self.r = v
        a, b = q.g.points[[46, 49]]
        t = (v - a) @ (b - a) / ((b - a) @ (b - a))
        radius = length(v - a - t[:, None] * (b - a))
        body = np.zeros(len(v), bool)
        body[q.body] = True
        body[q.head] = False
        body &= q.shells == 0

        def edges(mask):
            f = q.f[mask[q.f].all(1)]
            e = np.unique(
                np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1),
                axis=0,
            )
            return e, length(v[e[:, 0]] - v[e[:, 1]])

        e, d = edges((t > 0.2) & (t < 0.86) & (radius < 0.107) & (q.shells == 0))
        self.e = e[d > 0.002]
        self.ref = d[d > 0.002]
        # Restrict the collar to the arm and its junction with the flank.
        field = (
            smooth((t + 0.12) / 0.37)
            * smooth((1.18 - t) / 0.31)
            * smooth((0.142 - radius) / 0.045)
        )
        field *= smooth((-0.14 - v[:, 0]) / 0.065) * body
        ix = self.index = np.where(field > 0.02)[0]
        active = np.zeros(len(v), bool)
        active[ix] = True
        f = q.f[active[q.f].any(1)]
        self.faces = np.flatnonzero(active[q.f].any(1))
        e = np.unique(
            np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1),
            axis=0,
        )
        self.ext, local = np.unique(e, return_inverse=True)
        self.bones = q.skin.w[self.ext]
        self.local = local.reshape(-1, 2)
        self.i, self.j = e.T
        self.rest = v[self.j] - v[self.i]
        self.ds = length(self.rest)
        m = len(e)
        grad = (
            coo_matrix(
                (np.tile([-1.0, 1.0], m), (np.repeat(np.arange(m), 2), e.ravel())),
                shape=(m, len(v)),
            )
            .tocsc()[:, ix]
            .tocsr()
        )
        w = 1 / np.maximum(0.004, self.ds) ** 1.35
        w /= np.median(w)
        L = self.op = grad.T @ diags(w)
        # Screened differential skinning. No vertex outside this support moves.
        self.K = (L @ grad).tocsc()
        scale = np.maximum(0.04, field[ix]) ** -2
        self.matrix = self.K + diags(0.004 * scale)
        self.solve = splu(self.matrix).solve
        self.step = 0.8 / self.matrix.diagonal()

    def strain(self, v):
        return length(v[self.e[:, 0]] - v[self.e[:, 1]]) / self.ref

    def delta(self, v, a):
        r = Rotation.from_matrix(a @ self.g.A.transpose(0, 2, 1)).as_quat()
        for i, j in enumerate(self.g.parent):
            if j >= 0 and r[i] @ r[j] < 0:
                r[i] *= -1
        blend = self.bones @ r
        d = self.rest
        quats = blend[self.local[:, 0]] + blend[self.local[:, 1]]
        material = Rotation.from_quat(quats).apply(d)
        original = v[self.j] - v[self.i]
        dx = self.solve(self.op @ (material - original))
        cap = 0.052
        return dx * (cap / np.maximum(cap, length(dx)))[:, None]

    def correct(self, q, v, p, b, prop, original):
        from scipy.spatial import cKDTree

        def pairs(raw):
            i = raw[:, 0].astype(np.int64)
            return (i << 32) + raw[:, 1]

        base, raw, fold = original
        eligible = pairs(raw["bad"][~fold])
        allpairs = pairs(raw["bad"])
        old = self.strain(v)
        gain = smooth((np.percentile(abs(np.log(old)), 95) - 0.048) / 0.13)
        if gain < 0.001:
            return v, original, 0, 0
        delta = self.delta(v, b) * gain

        pinned = np.zeros(len(delta), bool)
        if len(raw["bad"]):
            nearby = self.r[np.unique(q.f[raw["bad"]])]
            pinned = cKDTree(nearby).query(self.r[self.index])[0] < 0.006
        value = delta.copy()
        if pinned.any():
            value[pinned] = 0.0
            for _ in range(55):
                value -= self.step[:, None] * (self.matrix @ (value - delta))
                value[pinned] = 0.0
        for j in range(8):
            out = v.copy()
            out[self.index] += value
            trial = q.policy.assess(out, p, b)
            stats, cn, ok = trial
            bad = cn["bad"]
            flags = ~np.isin(pairs(bad), allpairs) | (
                ~ok & ~np.isin(pairs(bad), eligible)
            )
            touch = q.pairs(out, prop)
            if (
                not flags.any()
                and not len(touch)
                and stats["nested"] <= base["nested"]
                and stats["straddle_mm"] <= base["straddle_mm"] + 0.0001
            ):
                new = self.strain(out)
                if (
                    np.percentile(new, 99) <= np.percentile(old, 99) + 0.0001
                    and abs(np.log(new)).mean() <= abs(np.log(old)).mean() + 0.0001
                ):
                    return out, trial, j, 1
                break
            affected = np.unique(np.r_[bad[flags].ravel(), touch[:, 0]])
            if not len(affected):
                break
            points = self.r[np.unique(q.f[affected])]
            gap = cKDTree(points).query(self.r[self.index])[0]
            pinned |= gap < 0.003 + 0.004 * j
            # Relax around fixed contact points without a sharp displacement step.
            value[pinned] = 0.0
            for _ in range(45):
                value -= self.step[:, None] * (self.matrix @ (value - delta))
                value[pinned] = 0.0
            value *= np.minimum(1, 0.052 / np.maximum(1e-9, length(value)))[:, None]
        for attenuation in (0.55, 0.23):
            out = v.copy()
            out[self.index] += attenuation * value
            trial = q.policy.assess(out, p, b)
            stats, cn, ok = trial
            if (
                stats["nested"] > base["nested"]
                or stats["straddle_mm"] > base["straddle_mm"] + 0.0001
            ):
                continue
            if (
                not np.isin(pairs(cn["bad"]), allpairs).all()
                or not np.isin(pairs(cn["bad"][~ok]), eligible).all()
            ):
                continue
            if len(q.pairs(out, prop)):
                continue
            new = self.strain(out)
            if (
                np.percentile(new, 99) <= np.percentile(old, 99) + 0.0001
                and abs(np.log(new)).mean() <= abs(np.log(old)).mean() + 0.0001
            ):
                return out, trial, j + 1, 1
        return v, original, j + 1, 0
