"""Isolated revision for the default male unarmed R03 bake. No page changes."""

from functools import lru_cache
import numpy as np
from scipy.spatial.transform import Rotation as Rot
from skin76 import norm, smooth
from paired_motion import unit


def ramp(a, b, x):
    return smooth((x - a) / (b - a))


def bind(rig, r, v3, rigid, local_fit, transfer_seams):
    """Reuse the carrier fit and seam transfer from the private R03 binding.

    All dimensions are metres. local_fit() returns the cervical sampling indices
    and the sparse affine operator. transfer_seams returns the seam-adjusted surface.
    These must correspond to the same registered material, in vertex order.
    """
    x, y, z = v3.T
    mask = (z > 1.411) & (abs(x) < 0.181)
    work = np.flatnonzero(mask)

    def humeral_basis(g):
        u = unit(r[g + 3] - r[g])
        e = unit(np.cross(u, [0, 1, 0]))
        q = unit(np.cross(e, u))
        return np.array([e, q, u]).T

    @lru_cache(None)
    def patch(g):
        h = 1 if g == 14 else -1
        B = humeral_basis(g)
        X = (v3 - r[g]) @ B
        offset = norm(X[:, :2])
        t = X[:, 2]
        gain = (
            ramp(0.199, 0.249, x * h)
            * ramp(0.187, 0.088, t)
            * ramp(-0.102, -0.024, t)
            * ramp(0.143, 0.091, offset)
        )
        sel = np.flatnonzero(gain > 0)
        return B, sel, X[sel], gain[sel]

    def support(w, p, R, g):
        direct = unit(p[g + 3] - p[g]) @ R[7]
        ang = np.rad2deg(np.arccos(np.clip(-direct[2], -1, 1)))
        bend = np.degrees(
            np.arccos(np.clip(unit(p[g + 3] - p[g]) @ unit(p[g + 5] - p[g + 3]), -1, 1))
        )
        # Keep the existing long sleeve path as the elbow locks out. A long
        # eccentric reach needs the extension room at the rear armhole.
        strength = ramp(61, 129, ang) * ramp(5.0, 12.0, bend)
        if strength == 0:
            return
        B, ids, X, gain = patch(g)
        mat = R[g] @ B
        Y = (w[ids] - p[g]) @ mat
        # Carry the load on the lateral deltoid and proximal sleeve.
        radial = Y.copy()
        radial[:, 2] = 0
        out = unit(np.array([1 if g == 14 else -1, 0.0, 0.23]))
        target = radial * 0.117
        target[:, 2] = 0.011 * ramp(-0.062, 0.028, Y[:, 2]) * ramp(0.16, 0.04, X[:, 2])
        target += 0.006 * (mat.T @ R[7] @ out)
        target *= ((0.61 if g == 14 else 0.36) * strength * gain)[:, None]
        w[ids] += target @ mat.T

    def lining(w, p, R, n):
        H = R[7].T @ R[11]
        turn = Rot.from_matrix(H).as_rotvec()
        ids, L = local_fit()
        # Filter only the residual after the matched chest and arm evaluation.
        k = (
            ramp(1.49, 1.552, z[ids])
            * ramp(1.61, 1.58, z[ids])
            * ramp(0.156, 0.106, abs(x[ids]))
            * (~rigid[ids])
        )
        d = w[ids] - n[ids]
        c = L @ (L @ (L @ d)) - d
        # Avoid sliding the top of the collar across the jaw hinge on axial turns.
        yaw = ramp(0.46, 0.90, abs(turn[2]))
        k *= 1.0 - yaw * ramp(-0.023, 0.019, y[ids]) * ramp(1.53, 1.57, z[ids])
        drv = ramp(0.10, 0.45, norm(turn))
        w[ids] += (drv * k * 0.96)[:, None] * c
        jaw = (p[11] - p[7]) @ R[7] + r[7] + H @ np.array([0.0, 0.113, 0.010])
        down = ramp(0.017, 0.050, 1.557 - jaw[2]) * ramp(0.73, 0.965, abs(H[0, 1]))
        if down > 0:
            ids = np.flatnonzero(mask & ~rigid)
            q = (w[ids] - p[7]) @ R[7] + r[7]
            X, Y, Z = v3[ids].T
            pt = q - jaw
            blend = (
                np.exp(
                    -0.5 * ((pt[:, 0] / 0.066) ** 2 + ((pt[:, 1] + 0.025) / 0.065) ** 2)
                )
                * ramp(1.38, 1.508, Z)
                * ramp(1.585, 1.52, Z)
                * ramp(0.181, 0.149, abs(X))
            )
            w[ids] -= (down * 0.009 * blend)[:, None] * R[7, :, 2]
        if drv > 0:
            clean = transfer_seams(w.copy(), n, rigid)
            w[ids] += drv * (clean[ids] - w[ids])
            # Preserve the affine motion of the folded facing at the upper zip.
            for sign in [-1, 1]:
                s0 = np.array([sign * 0.042, 0.082, 1.48])
                dist = norm(v3[work] - s0)
                sel = work[dist < 0.034]
                A = np.c_[v3[sel] - s0, np.ones(len(sel))]
                m = ramp(0.034, 0.014, norm(v3[sel] - s0)) * drv
                delta = w[sel] - v3[sel]
                w[sel] += m[:, None] * (A @ (np.linalg.pinv(A) @ delta) - delta)

    def apply(v, p, a, carrier=None):
        """Return a new array. Supply the original R03 pose, centres and bases.
        For active neck poses supply the same R03 carrier with cervical turns neutral.
        """
        if v.shape != v3.shape or p.shape != (76, 3) or a.shape != (76, 3, 3):
            raise ValueError("Expected registered Vault mesh and controls")
        w = v.copy()
        R = a @ rig.A.transpose(0, 2, 1)
        for g in (14, 46):
            support(w, p, R, g)
        if np.max(abs(R[8:12] - R[7])) > 1e-8:
            if carrier is None or carrier.shape != v.shape:
                raise ValueError("A matched cervical-neutral surface is required")
            lining(w, p, R, carrier)
            # Keep the facing at its existing bend when jaw flexion and axial
            # turn combine. The free lip has little room at the deep anterior fold.
            turn = Rot.from_matrix(R[7].T @ R[11]).as_rotvec()
            lock = ramp(0.48, 0.80, abs(turn[2])) * ramp(0.23, 0.44, -turn[0])
            # Avoid transmitting the collar correction into the placket below
            # the facing or the lateral yoke on combined neck rotations.
            oblique = ramp(0.32, 0.42, abs(turn[2])) * ramp(0.09, 0.19, norm(turn[:2]))
            side = oblique * ramp(0.02, 0.17, turn[0]) * ramp(0.55, 0.90, abs(turn[2]))
            keep = (1 - oblique * ramp(1.491, 1.475, z[work])) * (
                1 - side * ramp(0.127, 0.15, abs(x[work]))
            )
            touched = keep < 1.0
            ix = work[touched]
            w[ix] = v[ix] + (w[ix] - v[ix]) * keep[touched, None]
            if lock > 0:
                w[work] += (
                    lock * ramp(0.004, 0.036, y[work])[:, None] * (v[work] - w[work])
                )
        return w

    return apply
