"""Approved Vault male unarmed surface bake. Inputs are supplied privately.

The carrier is the complete pre-cervical surface evaluated twice on identical
controls except for cervical links. All coordinates use the registered R16
frame in metres. Frame 7 is the upper thorax, 8..10 the cervical chain and
11 the rigid head. Apply before projecting into the six actor cells.
"""

from functools import lru_cache
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Rot
from gate_motion import forward
from cervical_pair import isolate
from vault_lift_review import bind as bind_support
from skin76 import norm, smooth

UNARMED = frozenset(
    "free/Idle free/Walk free/Run free/Kick free/Punch free/Dodge free/Hit1 free/Hit2 free/Pickup free/Use body/Back body/Supine body/RiseBack body/Forward body/Prone body/RiseChest".split()
)


def ramp(a, b, x):
    return smooth((x - a) / (b - a))


def bind(rig, centres, rest, rigid_head, red_channel, *, revision="R04"):
    """Bind one registered Vault mesh. Red values are incident face means (0..255).
    rigid_head is the inherited R16 head selection before suit isolation.
    The callback supplied to the returned function evaluates the lower stack,
    with the caller's motion, material panel and boot treatment held fixed.
    """
    if revision not in ("R03", "R04"):
        raise ValueError("Unknown unarmed bake revision")
    v3 = np.asarray(rest)
    r = np.asarray(centres)
    red = np.asarray(red_channel)
    oldhead = np.asarray(rigid_head, dtype=bool)
    if (
        v3.ndim != 2
        or v3.shape[1] != 3
        or not len(v3)
        or r.shape != (76, 3)
        or oldhead.shape != (len(v3),)
        or red.shape != oldhead.shape
        or rig.A.shape != (76, 3, 3)
        or not np.isfinite(v3).all()
        or not np.isfinite(red).all()
        or not np.isfinite(r).all()
    ):
        raise ValueError("Expected registered Vault geometry and 76 rest frames")
    x, y, z = v3.T
    mask = (z > 1.411) & (abs(x) < 0.181)
    jaw = oldhead & (y > 0.072)
    hair = oldhead & (z > 1.595) & (red < 68)

    # Keep the full chin, mandible, ears, hair and cranial vault.
    def skullbase(y):
        return 1.599 - 0.047 * ramp(0.002, 0.073, y)

    protected = oldhead & ((z >= skullbase(y)) | hair | jaw)
    ring = mask & (z < 1.60) & (z > 1.447) & ~protected
    upper = (z > 1.125) & (abs(x) < 0.42)
    ctr0 = np.array([-0.005, -0.013, 1.55])

    def relative_motion(p, a):
        R = a @ rig.A.transpose(0, 2, 1)
        turns = Rot.from_matrix(R[7].T @ R[8:12]).as_rotvec()
        move = (
            (p[8:12] - p[7]) @ R[7]
            + r[7]
            - r[8:12]
            + np.einsum("nij,nj->ni", R[7].T @ R[8:12] - np.eye(3), ctr0 - r[8:12])
        )
        return R[7], turns, move

    def cubic(t):
        # Cubic interpolation of the four local rotations above the upper thorax.
        return np.column_stack(
            [4 * t * (1 - t) ** 3, 6 * t * t * (1 - t) ** 2, 4 * t**3 * (1 - t), t**4]
        )

    def weights(x, y, z):
        end = 1.584 - 0.031 * ramp(-0.012, 0.068, y)
        rad = np.hypot(x + 0.005, y + 0.013)
        perimeter = ramp(0.162, 0.081, rad)
        turnfield = ramp(1.496, end, z) * perimeter
        bendfield = ramp(1.472, skullbase(y), z) * perimeter
        return cubic(turnfield), cubic(bendfield)

    def compose(u, n, p, a):
        v = u.copy()
        v[upper] = n[upper]
        R, turns, move = relative_motion(p, a)
        i = np.flatnonzero(ring)
        q = (n[i] - p[7]) @ R + r[7]
        wt, wb = weights(*v3[i].T)
        phi = wb @ turns
        phi[:, 2] = wt @ turns[:, 2]
        off = wb @ move
        v[i] = (Rot.from_rotvec(phi).apply(q - ctr0) + ctr0 + off - r[7]) @ R.T + p[7]
        v[protected] = u[protected]
        v = clearance(v, n, p, a, protected)
        v = join(transfer(v, n, protected, turns[-1]), n, protected)
        return v

    @lru_cache(None)
    def affine_filter():
        sel = np.flatnonzero(mask & (z > 1.443) & (z < 1.621))
        v = v3[sel]
        tree = cKDTree(v)
        near = tree.sparse_distance_matrix(tree, 0.045, output_type="coo_matrix")
        near.data[:] = np.exp(-0.5 * (near.data / 0.017) ** 2)
        ids = near.row
        adj = near.col
        diff = (v[adj] - v[ids]) / 0.017
        base = np.c_[np.ones(len(ids)), diff]
        M = np.empty((len(v), 4, 4))
        for i in range(4):
            for j in range(4):
                M[:, i, j] = np.bincount(ids, base[:, i] * base[:, j] * near.data)
        f = np.linalg.inv(M + np.eye(4) * 1.0e-7)[:, 0]
        near.data *= np.einsum("ij,ij->i", f[ids], base)
        return sel, near.tocsr()

    def transfer(v, n, g, rot):
        ix, L = affine_filter()
        gain = (
            ramp(1.45, 1.50, z[ix])
            * ramp(1.600, 1.576, z[ix])
            * ramp(0.17, 0.11, abs(x[ix]))
            * ramp(0.025, 0.28, norm(rot))
        )
        gain[g[ix]] = 0
        d = v[ix] - n[ix]
        v[ix] += (0.90 * gain)[:, None] * (L @ d - d)
        return v

    @lru_cache(None)
    def seams():
        result = []
        for sg in [1, -1]:
            for cx, cy, cz, radius in [
                (0.090, -0.070, 1.5486, 0.013),
                (0.076, -0.083, 1.547, 0.010),
                (0.109, -0.036, 1.548, 0.013),
                (0.169, -0.021, 1.519, 0.023),
                (0.157, -0.018, 1.526, 0.014),
                (0.132, -0.036, 1.54, 0.014),
                (0.028, 0.051, 1.533, 0.015),
                (0.042, 0.082, 1.48, 0.017),
            ]:
                pt = [sg * cx, cy, cz]
                d = norm(v3 - pt) / radius
                ii = np.flatnonzero(d < 1)
                A = np.c_[v3[ii] - pt, np.ones(len(ii))]
                result.append((ii, A @ np.linalg.pinv(A), ramp(1, 0.53, d[ii])))
        return result

    def join(v, n, g):
        for ii, L, w in seams():
            h = v[ii] - n[ii]
            v[ii] += ((~g[ii]) * w * ramp(0.181, 0.166, abs(x[ii])))[:, None] * (
                L @ h - h
            )
        return v

    def clearance(v, n, p, a, protect):
        # Predicted underside of the lower jaw in the moving rib frame. A rolled
        # edge yields in the descending quadrant. Nothing pushes the head or arms.
        R = a @ rig.A.transpose(0, 2, 1)
        H = R[7].T @ R[11]
        delta = (p[11] - p[7]) @ R[7] + r[7] - r[11]
        jaw = r[11] + delta + H @ np.array([0.0, 0.113, 0.010])
        down = ramp(0.028, 0.070, 1.557 - jaw[2])
        side = ramp(0.18, 0.80, abs(H[0, 1]))
        if down * side > 1e-6:
            ii = np.flatnonzero(mask & ~protect)
            q = (n[ii] - p[7]) @ R[7] + r[7]
            t = (q - jaw) @ H
            along = ramp(0.026, -0.046, abs(t[:, 1]) - 0.062) * ramp(
                0.087, 0.026, abs(t[:, 0])
            )
            scale = (
                along
                * ramp(1.376, 1.524, z[ii])
                * ramp(0.181, 0.142, abs(x[ii]))
                * ramp(1.587, 1.532, z[ii])
            )
            v[ii] -= (
                down * side * (0.030 + 0.014 * ramp(0.06, 0.13, abs(jaw[0]))) * scale
            )[:, None] * R[7, :, 2]
        return v

    # The support field is bound to this mesh and its original material
    # neighborhoods. It must also run when the cervical chain is neutral.
    support = bind_support(rig, r, v3, protected, affine_filter, join) if revision == "R04" else None

    def bake(actor, action, p, a, evaluate):
        """Pass action=None only for offline unarmed range checks."""
        if actor != "Vault" or (action is not None and action not in UNARMED):
            raise ValueError("Only registered Vault male unarmed poses are supported")
        if (
            p.shape != (76, 3)
            or a.shape != (76, 3, 3)
            or not np.isfinite(p).all()
            or not np.isfinite(a).all()
        ):
            raise ValueError("Invalid joint controls")

        def sample(q, b):
            v = np.asarray(evaluate(q, b))
            if v.shape != v3.shape or not np.isfinite(v).all():
                raise ValueError("Wrong surface or nonfinite output")
            return v

        u = sample(p, a)
        rotations = a @ rig.A.transpose(0, 2, 1)
        if np.max(abs(rotations[8:12] - rotations[7])) <= 1.0e-8:
            result, carrier = u.copy(), None
        else:
            rotations[8:12] = rotations[7]
            q, b, _ = forward(rig, rotations, p[0] - r[0])
            n = sample(q, b)
            isolate((u, p, a), (n, q, b), np.arange(8, 12))
            carrier = u.copy()
            carrier[upper] = n[upper]
            result = compose(u, carrier, p, a)
        if support is not None:
            result = support(result, p, a, carrier)
        if (
            not np.array_equal(result[protected], u[protected])
            or not np.isfinite(result).all()
        ):
            raise ValueError("Head protection or finite surface invariant failed")
        return result

    return bake
