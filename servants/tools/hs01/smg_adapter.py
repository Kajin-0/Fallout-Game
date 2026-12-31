"""Re-evaluate a source-order arm snapshot without editing its rig or shapes."""

from copy import copy

import numpy as np
from scipy.spatial.transform import Rotation

from pose_shapes import Library
from skin76 import Skin, norm, smooth
from smg_binding import bind_native, diffuse


def register(q, source, hands):
    actor = q.q
    idx = source["arm_body_ids"]
    full = source["arm_full_ids"]
    test = source["arm_candidate_body"]
    # The Metal reference uses a common zero. The actual registered
    # outfit has a 1.02 micrometre translation discrepancy. Preserve its
    # own zero for both evaluations. The bind itself must be identical.
    if q.name == "Metal":
        np.testing.assert_allclose(actor.zero, source["zero"], atol=1.2e-6, rtol=0)
    else:
        np.testing.assert_array_equal(actor.zero, source["zero"])
    for a, b in [
        (q.body, source["body"]),
        (q.body[idx], full),
        (actor.v, source["native_body"]),
        (actor.w, source["weights"]),
        (actor.faces, source["faces"]),
        (actor.neutral, source["bind"]),
    ]:
        if not np.array_equal(a, b):
            raise ValueError(
                ("unregistered bind", a.shape, b.shape, np.max(np.abs(a - b)))
            )
    if not np.array_equal(
        np.sort(idx), np.flatnonzero(np.any(test != actor.v, axis=1))
    ):
        raise ValueError("outside arm footprint")
    if not np.isfinite(test).all() or np.intersect1d(full, q.head).size:
        raise ValueError("invalid body")
    # The locked source contains local offsets. Only a neutralized copy is
    # in the same coordinate space as the HS01 rest positions.
    arm = copy(actor)
    arm.metrics = []
    before = arm.deform()
    np.testing.assert_array_equal(q.v[: len(before)], before)
    arm.v = test.copy()
    after = arm.deform()

    def weights(v):
        m = bind_native(q.g, v, q.body, q.head, actor.w, actor.collar, actor.mix, hands)
        return diffuse(v, q.body, q.head, m, Library(q.g, []), 0.024)[0]

    base = weights(q.v)
    if np.max(abs(q.skin.w - base)) > 1.0e-9:
        raise ValueError("HS01 weights do not correspond to this source")
    rest = q.v.copy()
    rest[: len(after)] = after
    changed = np.flatnonzero((rest != q.v).any(1))
    if np.setdiff1d(changed, full).size:
        raise ValueError("neutralization changed unrelated vertices")
    w = weights(rest)
    # Do not diffuse ownership changes into the torso, head or hand shells.
    patch = (w - base).tocsr()
    fixed = np.ones(len(rest), bool)
    fixed[full] = False
    patch.data[np.repeat(fixed, np.diff(patch.indptr))] = 0
    patch.eliminate_zeros()
    result = copy(q)
    result.arm_ids = full
    result.v = rest
    result.skin = copy(q.skin)
    result.skin.w = base + patch
    result.skin.v = rest
    return result, full


class Register:
    def __init__(self, q, source, hands):
        self.q = q
        self.work, self.ids = register(q, source, hands)
        i = self.ids
        self.pre = Skin(q.g, q.v[i], q.skin.w[i].toarray())
        self.post = Skin(q.g, self.work.v[i], self.work.skin.w[i].toarray())
        self.z = source["native_body"][source["arm_body_ids"], 2]

    def apply(self, v, p, a):
        change = self.post.deform(p, a) - self.pre.deform(p, a)
        # Use the joint flexion and twist on the current HS01 performance.
        # These are the bend relief ranges supplied with the source patch.
        k = 49 if self.q.name == "Combat" else 17
        axes = np.diff(p[[k - 3, k, k + 3]], axis=0)
        bend = np.degrees(
            np.arccos(
                np.clip(np.prod(axes, axis=0).sum() / np.prod(norm(axes)), -1.0, 1.0)
            )
        )
        z = self.z
        if self.q.name == "Combat":
            turn = np.degrees(
                Rotation.from_matrix(a[48] @ self.q.g.A[48].T).magnitude()
            )
            gain = (
                1 - 0.76 * smooth((bend - 49) / 49) * smooth((z - 1.084) / 0.112)
            ) * (1 - smooth((turn - 19) / 23) * smooth((z - 1.185) / 0.125))
        else:
            gain = 1 - smooth((bend - 34) / 31) * smooth((z - 0.926) / 0.042) * (
                self.q.v[self.ids, 0] > 0
            )
        u = v.copy()
        u[self.ids] += gain[:, None] * change
        return u
