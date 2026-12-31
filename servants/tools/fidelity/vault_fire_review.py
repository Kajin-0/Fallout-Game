"""Pending review, Vault male 20-transform rifle shots only.

Pass in the *fitted* R03 matrices and existing clip metadata. Keep the
pelvis, planted legs, bind frames and all prop points. No runtime entry.
"""

import numpy as np
from scipy.spatial.transform import Rotation as R
from rig import rot, unit, align
from pauldron import ShellRig
import hands


def axis(v, a):
    return R.from_rotvec(unit(v) * np.deg2rad(a)).as_matrix()


def angle(a, b):
    return np.rad2deg(np.arccos(np.clip(unit(a) @ unit(b), -1, 1)))


def elbow(s, w, L, U, pole):
    u = unit(w - s)
    d = np.linalg.norm(w - s)
    z = (d * d + L * L - U * U) / (2 * d)
    if d <= abs(L - U) or d >= L + U:
        raise ValueError("Arm reach exceeded")
    return s + u * z + hands.plane(pole - s, u) * np.sqrt(L * L - z * z)


def limb(q, m, j, w, H, pole, twist, roll, kind):
    z = q.home
    p = m[:, :3, 3]
    s = p[j]
    e = elbow(s, w, q.L[j], q.L[j + 1], pole)
    p[j + 1] = e
    p[j + 2] = w
    a = unit(e - s)
    b = unit(w - e)
    u0 = z[j + 1] - z[j]
    b0 = z[j + 2] - z[j + 1]
    chest = m[1, :3, :3] @ q.zero[1, :3, :3].T
    U = align(chest @ u0, a) @ chest
    U = axis(a, twist) @ U
    L = axis(b, roll) @ align(U @ b0, b) @ U
    hand = H @ rot(90 + np.rad2deg(hands.spec("Vault", 1 if j == 5 else -1, kind)[2]))
    m[j : j + 3, :3, :3] = np.stack([U, L, hand]) @ q.zero[j : j + 3, :3, :3]


def setpose(q, a, i, pair):
    """Single and burst share the same three recoil pairs and two settles."""
    if q.name != "Vault" or a not in ("Raise", "RaiseHigh", "Fire", "FireHigh"):
        raise ValueError("Not a Vault firing key")
    if i not in range(5 if a.startswith("Raise") else 8):
        raise IndexError(i)
    if len(q.zero) != 20:
        raise ValueError("Expected original 20 transforms")
    m, r = pair
    m = m.astype("d").copy()
    p = m[:, :3, 3]
    hi = a.endswith("High")
    aim = a.startswith("Raise")
    if aim and i < 2:
        return pair
    source_index = i
    if aim:
        i = 7 if i == 2 else 0
    recoil = i in [1, 3, 5]
    rec = i in [6, 7]
    yaw = -40 if not hi else -44
    lean = [0, 4, -6, -3][0 if i in (0, 2, 4) else 1 if recoil else i - 4] - (
        4 if hi else 0
    )
    if aim:
        lean = [-7, -5, -2][source_index - 2] - (3 if hi else 0)
        yaw = [-41, -41, -40][source_index - 2] - (3 if hi else 0)
    F = rot(lean, 0, yaw)

    def branch(j, mat, children):
        m[j, :3, :3] = mat @ q.zero[j, :3, :3]
        for k in children:
            p[k] = p[j] + mat @ (q.home[k] - q.home[j])

    branch(1, F, [2, 4, 8])
    branch(2, rot(0, 0, -20), [3])
    branch(
        3,
        rot(
            -2.1 if hi else -4.0, 0, 1.35 if not aim else [-4, -1, 1][source_index - 2]
        ),
        [],
    )
    branch(4, rot(lean, 3, -29 if hi else -30), [5])
    branch(
        8,
        rot(
            lean,
            (-10 if rec and not hi else -7),
            (
                -56
                if hi
                else [-50, -53, -59, -55][
                    0 if i in (0, 2, 4) else 1 if recoil else i - 4
                ]
            ),
        ),
        [9],
    )
    o = np.array(r["prop"][:3])
    gun = np.array(r["prop"][3:]).reshape(3, 3)
    l = [-84.356, 333.534, 50.971, -93.297, -78.722, 10.614]
    hand = [47.939, -22.6, 133.472, -37.84, 1.018, 5.42]
    kinds = ["stock-", "under-"]
    # Local wrist contacts in mm and XYZ rotations relative to the rifle.
    for j, w, kind in [(5, hand, kinds[0]), (9, l, kinds[1])]:
        wrist = o + gun @ (np.array(w[:3]) * 0.001)
        H = gun @ rot(*w[3:])
        pole = o + gun @ np.array(
            ([0.155, -0.255, 0.143] if hi else [0.138, -0.255, 0.085])
            if j == 5
            else ([-0.36, 0.238, -0.025] if hi else [-0.418, 0.452, 0.114])
        )
        tw = (
            (-17 if hi else 9)
            if j == 5
            else (8 if hi else 22 if aim and source_index == 2 else 34)
        )
        limb(
            q,
            m,
            j,
            wrist,
            H,
            pole,
            tw,
            (24 if j == 5 else -68 if hi else -53) - tw,
            kind,
        )
    points = dict(r["points"])
    for j, k in [(5, "handA"), (9, "handB")]:
        points["elbow" + str(j)] = p[j + 1].tolist()
        points[k] = p[j + 2].tolist()
        frame = gun @ rot(*(hand if j == 5 else l)[3:])
        points["palm" + str(j)] = (
            p[j + 2] - (1 if j == 5 else -1) * frame[:, 0] * 0.046
        ).tolist()
        verts, _, _, groups = hands.geometry(
            "Vault", 1 if j == 5 else -1, kinds[(j - 5) // 4]
        )
        points["thumb" + str(j)] = (
            p[j + 2] + frame @ verts[groups == 5][-10:].mean(0)
        ).tolist()
    points["head"] = (
        p[3] + m[3, :3, :3] @ q.zero[3, :3, :3].T @ np.array([0.0, 0.03, 0.112])
    ).tolist()
    return m, dict(
        r,
        points=points,
        hands=kinds,
        review_fire=0.55 if aim and source_index == 2 else 1.0,
    )


class VaultFireReview(ShellRig):
    """Private review baker. Two small finishing strokes, independent of collisions."""

    def restore(self, key, index, m, row):
        super().restore(key, index, m, row)
        self.finish = 0.0
        if self.name == "Vault" and key in (
            "huntingRifle/Raise",
            "huntingRifle/RaiseHigh",
            "huntingRifle/Fire",
            "huntingRifle/FireHigh",
        ):
            self.finish = float(row.get("review_fire", 0.0))

    def skin(self):
        v = super().skin()
        if not self.finish:
            return v
        # Ease the pulled back edge of the left shoulder. Protect the neck seam.
        x, y, z = self.v.T
        weight = (
            np.maximum(
                0,
                1
                - ((x + 0.166) / 0.116) ** 2
                - ((y + 0.119) / 0.125) ** 2
                - ((z - 1.481) / 0.103) ** 2,
            )
            ** 2
        )
        weight[self.collar] = 0.0
        v += (
            weight[:, None]
            * self.finish
            * (self.d[1] @ np.array([0.006, 0.011, -0.012]))
        )
        return v

    def pose_index(self, v, groups):
        # Bend the last four cross sections of the stock index at the guard.
        if not self.finish:
            return v
        v = v.copy()
        finger = v[groups == 1].reshape(8, 9, 3)
        pivot = finger[3].mean(0)
        turn = axis(
            self.frames[5].T @ self.prop[2][:, 2], 2.5 * min(1.0, self.finish * 2)
        )
        finger[4:] = (finger[4:] - pivot) @ turn.T + pivot
        v[groups == 1] = finger.reshape(-1, 3)
        return v
