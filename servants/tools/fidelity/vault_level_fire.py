"""Opt-in Vault R16 level hold. Input is the P05.8 pose and row.

Load only for offline rifle review. Use LevelVaultFire to bake the resulting
controls, with the ordinary native baker and the existing shot schedule.
"""

import hands
import numpy as np
from rig import rot
from vault_fire_review import axis, limb
from vault_low_fire import LoweredVaultFire
from vault_rifle_arc import phase

# One placement for all cameras. mm, followed by pitch, roll and heading.
# From Raise 01 to 04, then pulse, recoil and the two recovery keys.
STD = [
    (226, 121, 939, 0, 0, 47),
    (214, 117, 923, 0, 0, 29),
    (208, 114, 918, 0, 0, 12),
    (207, 121, 934, 0, 0, 0),
    (207, 125, 966, 0, 0, 0),
    (207, 77, 957, 2, 0, 0),
    (207, 108, 938, 0, 0, 0),
    (207, 120, 931, 0, 0, 0),
]
HIGH = [
    (226, 121, 942, 0, 0, 47),
    (214, 117, 931, 0, 0, 29),
    (208, 114, 938, 0, 0, 12),
    (207, 131, 967, 0, 0, 0),
    (207, 135, 1001, 0, 0, 0),
    (207, 87, 992, 2, 0, 0),
    (207, 118, 973, 0, 0, 0),
    (207, 130, 964, 0, 0, 0),
]
ANCHORS = ("muzzle", "butt", "mount", "grip", "support")


def place(row, placement):
    origin = np.array(placement[:3]) * 0.001
    gun = rot(*placement[3:])
    before = np.array(row["prop"][:3])
    frame = np.reshape(row["prop"][3:], (3, 3))
    points = row["points"].copy()
    for marker in ANCHORS:
        local = frame.T @ (np.array(points[marker]) - before)
        points[marker] = (origin + gun @ local).tolist()
    return origin, gun, points


def setpose(q, a, i, pair):
    if q.name != "Vault" or len(q.zero) != 20:
        raise ValueError("Expected Vault R16")
    k = phase(a, i)
    if k < 0:
        return pair
    hi = a.endswith("High")
    src, row = pair
    m = src.astype(float).copy()
    p = m[:, :3, 3]
    o, g, points = place(row, (HIGH if hi else STD)[k])

    def pivot(j, frame, *children):
        m[j, :3, :3] = frame @ q.zero[j, :3, :3]
        for child in children:
            p[child] = p[j] + frame @ (q.home[child] - q.home[j])

    lean = [-3, -2, 0, 2, 6, 7.5, 4, 2][k]
    yaw = [-28, -29, -30, -31, -31, -32, -31, -31][k]
    chest = rot(lean, 0, yaw)
    pivot(1, chest, 2, 4, 8)
    pivot(2, rot(0, 0, -18), 3)
    # Keep the P05.8 world gaze when the trunk rocks.
    pivot(4, rot(lean, [3, 6, 8, 8, 8, 8, 8, 8][k], yaw + 11), 5)
    pivot(
        8,
        rot(
            lean,
            [-4, -6, -8, -8, -8, -8, -8, -8][k],
            yaw + [-6, -10, -14, -16, -16, -16, -16, -16][k],
        ),
        9,
    )

    # Over the comb with the thumb behind the tang. The palm base now
    # follows the forearm. Seat the support at the rear of the wood.
    right = (64.0534, -51.7654, 74.4834, -41.0218, 8.9315, 14.9625)
    left = (
        -90.6348,
        [356, 338, 329, 326, 326, 326, 326, 326][k],
        67.3207,
        -87.9556,
        -67.8187,
        5.4751,
    )
    # Pole targets about the standing shoulder girdle at discharge.
    rx = (
        [321, 313, 313, 325, 321][k - 3] + hi * [9, 18, 19, 12, 9][k - 3]
        if k >= 3
        else 0
    )
    lx = [-292, -288, -285, -290, -292][k - 3] if k >= 3 else 0
    for j, spec, shape, pole, twist, net in [
        (5, right, "stock+", (rx, -40, -282), 1, 20),
        (9, left, "under-", (lx, 120, -282), [10, 18, 29, 35, 36, 37, 36, 35][k], -55),
    ]:
        w = o + g @ (np.array(spec[:3]) * 0.001)
        H = g @ rot(*spec[3:])
        if k < 3:
            # Get the cuff around the butt during the turn from carry.
            target = np.array(
                (
                    [
                        (0.451, -0.063, 1.233),
                        (0.401, -0.134, 1.19),
                        (0.349, -0.191, 1.110),
                    ]
                    if j == 5
                    else [
                        (-0.32, 0.10, 1.11),
                        (-0.293, 0.19, 1.087),
                        (-0.226, 0.287, 1.093),
                    ]
                )[k]
            )
        else:
            target = np.array([0.016, 0.018, 1.387]) + chest @ (np.array(pole) * 0.001)
        limb(q, m, j, w, H, target, twist, net - twist, shape)
        side = 1 if j == 5 else -1
        points["handA" if j == 5 else "handB"] = w.tolist()
        points["elbow" + str(j)] = p[j + 1].tolist()
        points["palm" + str(j)] = (w - side * 0.046 * H[:, 0]).tolist()
        v, _, _, labels = hands.geometry("Vault", side, shape)
        points["thumb" + str(j)] = (w + H @ v[labels == 5][-10:].mean(0)).tolist()

    head = m[3, :3, :3] @ q.zero[3, :3, :3].T
    points["head"] = (p[3] + head @ np.array([0, 0.03, 0.112])).tolist()
    return m, dict(
        row,
        points=points,
        hands=["stock+", "under-"],
        prop=[*o, *g.ravel()],
        review_fire=1.0,
    )


class LevelVaultFire(LoweredVaultFire):
    """Small hand and garment finishes driven only by the firing pose."""

    def init_ease(self, beta):
        super().init_ease(beta + 120)

    def pose_index(self, v, groups):
        if self.shapes[5] != "stock+" or not self.finish:
            return super().pose_index(v, groups)
        v = v.copy()
        finger = v[groups == 1].reshape(8, 9, 3)
        hinge = finger[3].mean(0)
        curl = axis(self.frames[5].T @ self.prop[2][:, 2], 9)
        finger[4:] = (finger[4:] - hinge) @ curl.T + hinge
        v[groups == 1] = finger.reshape(-1, 3)
        return v

    def deform(self):
        v = super().deform()
        if not self.finish:
            return v
        x, y, z = self.source.v.T

        def patch(a, b, c, r, s, t):
            return np.maximum(
                0, 1 - ((x - a) / r) ** 2 - ((y - b) / s) ** 2 - ((z - c) / t) ** 2
            )

        # Soften the sleeve crown below the fixed collar and give the
        # inside of the left sleeve a fold opposite the side seam.
        cap = patch(np.sign(x) * 0.223, -0.033, 1.507, 0.134, 0.226, 0.144) ** 1.5
        cap[self.source.body[self.collar]] *= 1 - self.mix.ravel()
        sleeve = patch(-0.216, -0.067, 1.302, 0.098, 0.114, 0.133) ** 2
        seam = patch(-0.188, 0.051, 1.283, 0.091, 0.109, 0.13) ** 2
        delta = (
            cap[:, None] * [0, 0, -0.016]
            + sleeve[:, None] * [-0.014, 0.006, 0]
            + seam[:, None] * [0.013, -0.006, 0]
        )
        delta[self.source.head] = 0
        return v + self.finish * (delta @ self.d[1].T)
