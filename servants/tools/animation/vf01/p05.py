"""VF01 P05 | local gradient-domain shoulder rotation, applied after native DQ."""

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation
from scipy.sparse.csgraph import connected_components


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def point(m, x):
    return x @ m[:3, :3].T + m[:3, 3]


def unit(x):
    return x / np.linalg.norm(x)


def factor(M):
    return splu(
        M.tocsc(),
        permc_spec="MMD_AT_PLUS_A",
        diag_pivot_thresh=0,
        options={"SymmetricMode": True},
    )


class Patch:
    def __init__(self, q, side, cfg):
        self.cfg = cfg
        sign = 1 if side == "R" else -1
        n = q.names.index
        self.ch = n("chest")
        self.cl = n("clavicle." + side)
        self.u = n("upper." + side)
        self.arm = "upper." + side
        p = q.world
        a = p[:, 0] * sign
        z = p[:, 2]
        domain = (
            (a > cfg.p05_domain_00)
            & (z > cfg.p05_domain_01)
            & (z < cfg.p05_domain_02)
            & ~q.keep
        )
        domain[q.body[q.neck]] = False
        tri = q.faces[domain[q.faces].any(1)]
        ids, ff = np.unique(tri.ravel(), return_inverse=True)
        ff = ff.reshape(-1, 3)
        xyz = p[ids]
        x, y, z = xyz.T
        x = x * sign
        # Cotangent triangle stiffness, nonnegative symmetric edge weights.
        u, v, w = ff.T
        e = xyz[v] - xyz[u]
        f = xyz[w] - xyz[u]
        area = np.linalg.norm(np.cross(e, f), axis=1)
        cot = np.stack(
            [
                np.sum((xyz[i] - xyz[k]) * (xyz[j] - xyz[k]), 1) / area / 2
                for i, j, k in ((u, v, w), (v, w, u), (w, u, v))
            ]
        )
        E = coo_matrix(
            (cot.T.ravel(), (ff.ravel(), np.roll(ff, -1, axis=1).ravel())),
            shape=(len(ids),) * 2,
        ).tocsr()
        E = E + E.T
        E.data = np.clip(E.data, cfg.p05_E_03, cfg.p05_E_04)
        L = diags(E.sum(1).A1) - E
        mass = np.bincount(ff.ravel(), np.repeat(area / 6, 3), minlength=len(ids))
        _, components = connected_components(E, directed=False)
        ok = components == np.argmax(np.bincount(components))
        W = q.weights[ids]
        raw = (
            W[:, self.u] + W[:, n("sleeve." + side)] + W[:, n("forearm." + side)]
        ).astype(float)
        # Segment the unbridged cross section by connectivity in the bind pose.
        # The sleeve and sidewall can be a few millimetres apart here.
        # Define anchor values along the two walls at the bottom of the armscye.
        t0 = ss(cfg.p05_t0_05, cfg.p05_t0_06, raw)
        low = z < cfg.p05_low_07
        _, comp = connected_components(E[low][:, low], directed=False)
        med = {k: np.median(x[low][comp == k]) for k in np.unique(comp)}
        t0[low] = np.array([float(med[k] > cfg.p05_t0_08) for k in comp])
        t0 = np.maximum(
            t0,
            ss(cfg.p05_t0_09, cfg.p05_t0_10, x) * ss(cfg.p05_t0_11, cfg.p05_t0_12, z),
        )
        smooth = cfg.p05_smooth_13
        h = factor(L + diags(mass / smooth**2)).solve(mass * t0 / smooth**2)
        h = ss(cfg.p05_h_14, cfg.p05_h_15, h)
        # Soft positional constraints in anchored material, free transition at the joint.
        hard = (
            ok
            & domain[ids]
            & (x > cfg.p05_hard_16)
            & (z > cfg.p05_hard_17)
            & (z < cfg.p05_hard_18)
        )
        free = (
            ss(cfg.p05_free_19, cfg.p05_free_20, x)
            * ss(cfg.p05_free_21, cfg.p05_free_22, z)
            * ss(cfg.p05_free_23, cfg.p05_free_24, z)
        )
        # Restrict changes far from the moving sleeve.
        free *= ss(0.0, cfg.p05_free_25, h) * ss(1.0, cfg.p05_free_26, h)
        # Include outer cap for rolling, lock only the distant torso and distal sleeve.
        free = np.maximum(
            free,
            ss(cfg.p05_free_27, cfg.p05_free_28, x)
            * ss(cfg.p05_free_29, cfg.p05_free_30, z)
            * ss(cfg.p05_free_31, cfg.p05_free_32, z),
        )
        self.h = h = ss(cfg.p05_h_33, cfg.p05_h_34, h)
        self.side = side
        hard &= free > cfg.p05_hard_35
        J = np.flatnonzero(hard)
        self.h = h
        self.free = free
        self.ids = ids
        self.J = J
        self.out = ids[J]
        self.p = xyz
        self.mass = mass
        penalty = (
            mass[J]
            / (cfg.p05_penalty_36 + cfg.p05_penalty_37 * free[J] ** cfg.p05_penalty_38)
            ** 2
        )
        support = (
            ss(cfg.p05_support_39, cfg.p05_support_40, h)
            * ss(cfg.p05_support_41, cfg.p05_support_42, z)
            * ss(cfg.p05_support_43, cfg.p05_support_44, z)
        )
        self.sup = (mass * support / cfg.p05_sup_45**2)[J]
        self.chest = (
            mass * ss(cfg.p05_sup_46, cfg.p05_sup_47, h) * free / cfg.p05_sup_48**2
        )[J]
        self.penalty = penalty
        self.system = factor(L[J][:, J] + diags(penalty + self.sup + self.chest))
        # Edge field as 3 sparse operators; average endpoint rotations.
        self.grad = E[J].tocsr()
        i, j = self.grad.nonzero()
        self.edge = xyz[J[i]] - xyz[j]
        self.ops = []
        for k in range(3):
            g = self.grad.copy()
            g.data = g.data * self.edge[:, k] * 0.5
            self.ops.append((g, g.sum(1).A1))
        self.boundary = self.grad[:, ~hard].tocsr()
        self.b = ids[~hard]
        self.axis = unit(
            np.array(q.profile["rest"]["forearm." + side])[:3, 3]
            - np.array(q.profile["rest"][self.arm])[:3, 3]
        )
        self.side = side
        self.pivot = np.array(q.profile["rest"][self.arm])[:3, 3]
        self.hold = mass[J] / (cfg.p05_hold_49**2)
        self.L = L[J][:, J]
        self.calc = (
            ss(cfg.p05_calc_50, cfg.p05_calc_51, self.free[J])
            * ss(cfg.p05_calc_52, cfg.p05_calc_53, self.h[J])
            * ss(1.0, cfg.p05_calc_54, self.h[J])
        )
        self.relax = factor(L[J][:, J] + diags(self.hold + penalty))
        self.morph = ss(cfg.p05_morph_55, cfg.p05_morph_56, free[J]) * ss(
            cfg.p05_morph_57, cfg.p05_morph_58, h[J]
        )

    def apply(self, m, V):
        cfg = self.cfg
        c, u = m[self.ch], m[self.u]
        v = c[:3, :3].T @ u[:3, :3] @ self.axis
        elev = np.degrees(np.arccos(np.clip(-v[2], -1.0, 1.0)))
        mix = ss(cfg.p05_mix_59, cfg.p05_mix_60, elev)
        if mix < 1.0e-8:
            return
        rv = Rotation.from_matrix(c[:3, :3].T @ u[:3, :3]).as_rotvec()
        field = c[:3, :3] @ Rotation.from_rotvec(self.h[:, None] * rv).as_matrix()
        B = self.boundary @ V[self.b] + self.penalty[:, None] * V[self.out]
        B += self.sup[:, None] * point(u, self.p[self.J]) + self.chest[:, None] * point(
            c, self.p[self.J]
        )
        for k, (g, s) in enumerate(self.ops):
            B += g @ field[:, :, k] + s[:, None] * field[self.J, :, k]
        target = self.system.solve(B)
        center = point(u, self.pivot)
        axis = u[:3, :3] @ self.axis
        # Elliptical support down the proximal sleeve.
        coupled = self.boundary @ V[self.b]
        for k in range(5):
            delta = target - center
            z = delta @ axis
            radial = delta - np.clip(z, 0, cfg.p05_radial_61)[:, None] * axis
            length = np.maximum(cfg.p05_length_62, np.linalg.norm(radial, axis=1))
            radius = cfg.p05_radius_63 - cfg.p05_radius_64 * ss(
                cfg.p05_radius_65, cfg.p05_radius_66, z
            )
            t = (
                self.morph
                * ss(cfg.p05_t_67, cfg.p05_t_68, z)
                * np.clip((radius - length) / length, 0, cfg.p05_t_69)
            )
            energy = (self.hold * t)[:, None] * radial
            tension = (coupled - self.L @ target) * self.calc[:, None]
            target += self.relax.solve(energy + cfg.p05_target_70 * tension)
        V[self.out] += mix * (target - V[self.out])


class Correction:
    def __init__(self, q, cfg):
        self.patches = [Patch(q, s, cfg) for s in "LR"]

    def apply(self, m, before):
        for patch in self.patches:
            patch.apply(m, before)
        return before
