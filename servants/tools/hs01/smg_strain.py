"""Bounded strain relief around registered shoulder and sleeve contact constraints."""

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree

from skin76 import norm, smooth


class Tension:
    def __init__(self, F):
        self.F = F
        self.q = q = F.q
        ix = F.index
        # Material lengths from the unbent sleeve, shared by every action.
        e = np.column_stack([F.i, F.j])
        include = (F.size > 0.001) & (F.size < 0.045)
        e = e[include]
        self.i, self.j = e.T
        self.length = F.size[include]
        m = len(e)
        self.ext, local = np.unique(e, return_inverse=True)
        self.a, self.b = local.reshape(-1, 2).T
        D = (
            coo_matrix(
                (np.tile([-1.0, 1.0], m), (np.repeat(np.arange(m), 2), e.ravel())),
                shape=(m, len(q.v)),
            )
            .tocsc()[:, ix]
            .tocsr()
        )
        k = (0.006 / np.maximum(0.0025, self.length)) ** 1.35
        self.grad = D.T @ diags(k)
        self.reg = reg = 0.018 + 0.025 * (1 - F.field) ** 2
        self.mat = (self.grad @ D + diags(reg)).tocsc()
        self.solve = splu(self.mat).solve
        self.col = np.searchsorted(self.ext, ix)
        self.fade = (
            smooth((np.abs(q.v[ix, 0]) - 0.172) / 0.037)
            * smooth((q.v[ix, 2] - 0.99) / 0.072)
            * smooth((1.58 - q.v[ix, 2]) / 0.064)
        )

    def propose(self, v):
        x = v[self.ext].copy()
        rest = x[self.b] - x[self.a]
        for _ in range(5):
            edge = x[self.b] - x[self.a]
            d = norm(edge)
            z = self.length / np.maximum(d, 1.0e-6) - 1.0
            target = edge * (1.0 + np.clip(z, -0.75, 0.24)[:, None])
            disp = self.solve(self.grad @ (target - rest))
            x[self.col] = v[self.F.index] + disp
        return (
            disp
            * (self.fade * np.minimum(1, 0.037 / np.maximum(norm(disp), 1.0e-7)))[
                :, None
            ]
        )

    def fit(self, v, p, b, prop, audit):
        F = self.F
        q = self.q
        original, raw, fold = audit
        key = q.policy.gate.key
        allpairs = key(raw["bad"])
        blocked = key(raw["bad"][~fold])
        ix = F.index
        base = self.propose(v)
        probes = raw["bad"].ravel()
        base *= 0.42
        value = base.copy()
        for attempt in range(5):
            if len(probes):
                gap = cKDTree(q.v[np.unique(q.f[probes])]).query(
                    q.v[ix], distance_upper_bound=0.094
                )[0]
                value *= smooth((gap - 0.005 - 0.004 * attempt) / 0.030)[:, None]
            x = v.copy()
            x[ix] += value
            stats, raw2, fold2 = trial = q.policy.assess(x, p, b)
            bad = raw2["bad"]
            touched = ~np.isin(key(bad), allpairs) | (
                ~fold2 & ~np.isin(key(bad), blocked)
            )
            cuts = q.pairs(x, prop)
            deeper = stats["straddle_mm"] > original["straddle_mm"] + 0.0001
            if (
                not touched.any()
                and not len(cuts)
                and not deeper
                and stats["nested"] <= original["nested"]
            ):
                return x, trial, attempt
            faces = np.unique(np.r_[bad[touched].ravel(), cuts[:, 0]])
            if deeper or stats["nested"] > original["nested"]:
                faces = np.union1d(faces, bad.ravel())
            probes = faces
        return v, audit, 5
