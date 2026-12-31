"""Opt-in R16 firing fit for the existing level shot controls.

Apply once to the P05.9 controls and metadata. Bake with DrapedVaultFire.
The camera, R03 model and animation clocks stay in the normal baker.
"""

import hands
import numpy as np
from rig import rot
from scipy.sparse import csr_matrix, diags, eye
from scipy.sparse.linalg import splu
from vault_fire_review import limb
from vault_level_fire import LevelVaultFire, place
from vault_rifle_arc import phase

# Raise 01..04, discharge, recoil, recovery 06 and return 07.
# Coordinates in mm, then pitch, roll and yaw in degrees.
STD = [
    (226, 121, 942, 0, 0, 47),
    (214, 117, 938, 0, 0, 29),
    (210, 116, 956, 0, 0, 11),
    (213, 119, 993, 0, 0, -4),
    (212, 118, 1035, 0, 0, -4),
    (213, 89, 1020, 2, 0, -4),
    (213, 109, 1005, 0, 0, -4),
    (213, 118, 994, 0, 0, -4),
]
HIGH = [
    (226, 121, 945, 0, 0, 47),
    (214, 117, 944, 0, 0, 29),
    (210, 116, 970, 0, 0, 11),
    (217, 120, 1010, 0, 0, -5),
    (214, 120, 1049, 0, 0, -5),
    (216, 92, 1034, 2, 0, -5),
    (216, 111, 1019, 0, 0, -5),
    (217, 119, 1009, 0, 0, -5),
]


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
    yaw = [-28, -29, -29, -29, -29, -31, -30, -29][k]
    chest = rot(lean, 0, yaw)
    pivot(1, chest, 2, 4, 8)
    pivot(2, rot(0, 0, -18), 3)
    # Keep the P05.9 world gaze when the trunk rocks.
    pivot(
        4,
        rot(lean, [3, 6, 8, 8, 8, 8, 8, 8][k], yaw + [11, 10, 7, 4, 4, 4, 4, 4][k]),
        5,
    )
    pivot(
        8,
        rot(
            lean,
            [-4, -6, -8, -8, -8, -8, -8, -8][k],
            yaw + [-6, -9, -10, -11, -11, -13, -12, -11][k],
        ),
        9,
    )

    # Over the comb with the thumb behind the tang. The palm base now
    # follows the forearm. Seat the support at the rear of the wood.
    right = (59.60070, -56.89532, 74.14333, -39.47999, 6.91257, 11.82795)
    left = (
        -90.6348,
        [356, 336, 326, 324, 324, 324, 324, 324][k],
        67.3207,
        -87.9556,
        -67.8187,
        5.4751,
    )
    # Pole targets about the standing shoulder girdle at discharge.
    rx = [0, 0, 0, 315, 316, 306, 315, 315][k] + hi * 3
    lx = -332
    for j, spec, shape, pole, twist, net in [
        (5, right, "stock+", (rx, -40, -282), 1, 20),
        (9, left, "under-", (lx, 120, -282), [10, 18, 26, 29, 30, 32, 31, 29][k], -55),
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


class DrapedVaultFire(LevelVaultFire):
    def __init__(self, masters, name):
        super().__init__(masters, name)
        b = self.source.v.astype(float)
        x, y, z = b.T

        def patch(a, b, c, r, s, t):
            return np.maximum(
                0, 1 - ((x - a) / r) ** 2 - ((y - b) / s) ** 2 - ((z - c) / t) ** 2
            )

        # Spread the displacement difference across the shoulder fabric,
        # leaving the protected head and collar insert as boundary values.
        back = patch(-0.175, -0.066, 1.491, 0.168, 0.229, 0.151)
        front = patch(0.171, -0.04, 1.499, 0.14, 0.18, 0.11)
        blend = np.maximum(back, front * 0.75)
        blend[self.source.head] = 0
        i = self.faces.ravel()
        j = np.roll(self.faces, 1, axis=1).ravel()
        keep = blend[i] > 0
        i, j = i[keep], j[keep]
        w = np.maximum(0.003, np.linalg.norm(b[i] - b[j], axis=1)) ** -1.42
        A = csr_matrix((w, (i, j)), shape=(len(b), len(b)))
        A = A + A.T
        op = diags(240 * blend**2 / np.maximum(A.sum(axis=1).A1, 1)) @ A
        take = np.flatnonzero(blend > 0)
        mat = diags(1 + op.sum(axis=1).A1) - op
        self.drape = splu(mat[take][:, take].tocsc())
        self.load = eye(len(b), format="csr")[take] - mat[take]
        self.panel = take
        self.fill = patch(-0.205, -0.110, 1.464, 0.121, 0.134, 0.098) ** 1.5
        self.fill[self.source.head] = 0
        # Take up a little fabric where the back of the stock sits.
        self.crease = patch(0.232, -0.071, 1.221, 0.071, 0.106, 0.083) ** 1.5
        self.crease[self.source.head] = 0
        # Ease the two sides of the left underarm fold in the chest
        # frame. These strokes are fixed in garment coordinates.
        front_fold = patch(-0.235, 0.024, 1.358, 0.051, 0.052, 0.056) ** 2
        back_fold = patch(-0.202, -0.070, 1.290, 0.052, 0.060, 0.056) ** 2
        self.fold = front_fold * (y - 0.024) + back_fold * (y + 0.070)
        self.fold[self.source.head] = 0

    def deform(self):
        v = super().deform()
        if not self.finish:
            return v
        d = self.drape.solve(self.load @ (v - self.source.v @ self.d[1].T))
        d *= np.minimum(
            1, 0.026 / np.maximum(1e-8, np.linalg.norm(d, axis=1, keepdims=True))
        )
        v[self.panel] += d * self.finish
        v += self.fill[:, None] * self.finish * [-0.005, -0.004, 0.001]
        v[:, 2] += 0.019 * self.crease * self.finish
        v += self.fold[:, None] * self.finish * (self.d[1] @ [0.38, -0.48, 0.0])
        return v
