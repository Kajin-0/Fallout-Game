"""VF01-P05-R01. Screened thin-shell edge relaxation on the posed P05 shoulders."""

import numpy as np
from scipy.sparse import coo_matrix, diags
from .p05 import ss, factor


class Shoulder:
    def __init__(self, patch, cfg):
        self.cfg = cfg
        self.p = patch
        sign = 1 if patch.side == "R" else -1
        x, y, z = patch.p.T
        x = x * sign
        # Local, smooth bind-space weights. Anchor the low rib wall and distal arm.
        blend = (
            ss(cfg.r01_blend_00, cfg.r01_blend_01, x)
            * ss(cfg.r01_blend_02, cfg.r01_blend_03, z)
            * ss(cfg.r01_blend_04, cfg.r01_blend_05, z)
            * ss(cfg.r01_blend_06, cfg.r01_blend_07, patch.free)
        )
        J = patch.J
        sel = np.flatnonzero(blend[J] > cfg.r01_sel_08)
        ids = J[sel]
        self.idx = ids
        self.out = patch.ids[ids]
        grad = patch.grad[sel].tocoo()
        ii, jj = grad.row, grad.col
        # Undirected unique edges plus the Dirichlet boundary.
        loc = np.full(len(x), -1)
        loc[ids] = np.arange(len(ids))
        keep = (loc[jj] < 0) | (ids[ii] < jj)
        ii = ii[keep]
        jj = jj[keep]
        w = grad.data[keep]
        j = loc[jj]
        k = j >= 0
        e = np.arange(len(j))
        incidence = coo_matrix(
            (
                np.r_[np.ones(len(ii)), -np.ones(k.sum())],
                (np.r_[ii, j[k]], np.r_[e, e[k]]),
            ),
            shape=(len(ids), len(e)),
        ).tocsr()
        self.a = ids[ii]
        self.b = jj
        self.d = np.linalg.norm(patch.p[self.a] - patch.p[self.b], axis=1)
        self.G = incidence.multiply(w).tocsr()
        L = self.G @ incidence.T
        mass = patch.mass[ids]
        self.K = factor(
            L + diags(mass / (cfg.r01_K_09 + cfg.r01_K_10 * blend[ids]) ** 2)
        )
        self.mass = mass
        self.blur = factor(L * cfg.r01_blur_11**2 + diags(mass))
        self.fade = ss(0, cfg.r01_fade_12, blend[ids])[:, None]

    def apply(self, m, V):
        cfg = self.cfg
        p = self.p
        v = m[p.ch, :3, :3].T @ m[p.u, :3, :3] @ p.axis
        power = ss(
            cfg.r01_power_13,
            cfg.r01_power_14,
            np.degrees(np.arccos(np.clip(-v[2], -1.0, 1.0))),
        )
        if power <= 0:
            return
        f = V[p.ids].copy()
        base = f[self.idx]
        for iteration in range(6):
            e = f[self.a] - f[self.b]
            ratio = np.sqrt(np.einsum("ij,ij->i", e, e)) / self.d
            # Soft strain limits. De-emphasize very short, unreliable directions.
            error = np.maximum(
                cfg.r01_error_15 - ratio, 0
            ) - cfg.r01_error_16 * np.maximum(ratio - cfg.r01_error_17, 0)
            step = self.K.solve(
                self.G @ ((error / np.sqrt(ratio**2 + cfg.r01_step_18**2))[:, None] * e)
            )
            raw = step + cfg.r01_raw_19 * (f[self.idx] - base)
            f[self.idx] = base + self.fade * self.blur.solve(self.mass[:, None] * raw)
        V[self.out] += power * (f[self.idx] - base)


class Correction:
    def __init__(self, model, cfg):
        self.patches = [Shoulder(p, cfg) for p in model.patches]

    def apply(self, m, V):
        for p in self.patches:
            p.apply(m, V)
        return V
