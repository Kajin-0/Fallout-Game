"""Vault rotation-only inverse kinematics over registered rifle keys."""

import numpy as np
from rig import rot, align, unit
from rig_lock import forward, rotation
from rifle_stance import elbow, rotate, blend
import rifle_limits as limits


def stance(q, pose, row, yaw=0, pitch=0, aim=0, offset=(0.0, 0.0, 0.0), lean=0, head=0.55):
    m = pose.astype("d")
    m[0, :3, 3] += offset
    m[1, :3, :3] = rot(x=lean, z=yaw) @ m[1, :3, :3]
    for j in (2, 3):
        m[j, :3, :3] = blend(m[j, :3, :3], m[1, :3, :3] @ q.zero[1, :3, :3].T @ q.zero[j, :3, :3], head)
    m = forward(m, q.zero)
    for j in (12, 16):
        a = m[j, :3, 3]
        c = q.p[j + 2]
        b = elbow(a, c, *q.L[j : j + 2], q.p[j + 1])
        segment(m, q, j, a, b)
        segment(m, q, j + 1, b, c)
        m[j + 2 : j + 4] = pose[j + 2 : j + 4]
    row = {k: v for k, v in row.items() if k not in ("rifle_yoke", "rifle_support", "rifle_placement")}
    pts = row["points"] = dict(row["points"])
    target = q.p.copy()
    if q.prop is not None:
        R = rot(x=pitch, z=aim)
        pivot = q.notes["muzzle"]

        def turn(x):
            return pivot + R @ (x - pivot)

        _, o, F = q.prop
        row["prop"] = turn(o).tolist() + (R @ F).ravel().tolist()
        for name, x in q.notes.items():
            pts[name] = turn(x).tolist()
        for j in [5, 9]:
            if str(j) in q.rifle_hold or (j == 5 and "Idle" in q.tag):
                target[j + 2] = turn(q.p[j + 2])
                m[j + 2, :3, :3] = R @ m[j + 2, :3, :3]
    return m, row, target


def segment(m, q, j, a, b):
    m[j, :3, 3] = a
    m[j, :3, :3] = align(q.p[j + 1] - q.p[j], b - a) @ q.stored[j, :3, :3]


def solve(q, m, j, wrist, delta=(0.0, 0.0, 0.0), arc=0, twist=0, roll=0, out=0, guide=None, blend_in=0):
    base = m[j - 1, :3, 3]
    r, a, b = q.L[j - 1 : j + 2]
    v = q.p[j] - q.p[j - 1] + delta
    t = wrist - base
    u = unit(t)
    along = max(r * (unit(v) @ u), (t @ t + r * r - (a + b - 0.001) ** 2) / (2 * np.linalg.norm(t)))
    if abs(along) >= r:
        raise ValueError("unreachable grip")
    shoulder = base + along * u + np.sqrt(r * r - along * along) * unit(v - u * (u @ v))
    C = m[1, :3, :3] @ q.zero[1, :3, :3].T
    axis = wrist - shoulder
    pole = q.p[j + 1] + 0.55 * (shoulder - q.p[j]) + 0.45 * (wrist - q.p[j + 2])
    pole += (1 if j == 5 else -1) * out * (m[1, :3, :3] @ q.zero[1, :3, :3].T)[:, 0]
    if guide is not None:
        pole = shoulder + C @ guide
    e = elbow(shoulder, wrist, a, b, pole)
    e = shoulder + rotate(axis, np.deg2rad(arc)) @ (e - shoulder)
    for k, x, y in [(j - 1, base, shoulder), (j, shoulder, e), (j + 1, e, wrist)]:
        segment(m, q, k, x, y)
        if blend_in and k <= j:
            ideal = align(C @ (q.home[k + 1] - q.home[k]), y - x) @ C @ q.zero[k, :3, :3]
            m[k, :3, :3] = blend(m[k, :3, :3], ideal, blend_in)
    m[j + 2, :3, 3] = wrist
    for k, x, deg in [(j, e - shoulder, twist), (j + 1, wrist - e, roll)]:
        m[k, :3, :3] = rotate(x, np.deg2rad(deg)) @ m[k, :3, :3]


def mark(m, row, old):
    m[:, :3, :3] = rotation(m[:, :3, :3])
    p = m[:, :3, 3]
    pts = row["points"]
    for tag, j in dict(
        belt=0, handA=7, handB=11, elbow5=6, elbow9=10, kneeA=13, kneeB=17, bootA=14, bootB=18
    ).items():
        if tag in pts:
            pts[tag] = p[j].tolist()
    for name, j in [("head", 3), ("palm5", 7), ("thumb5", 7), ("palm9", 11), ("thumb9", 11)]:
        if name in pts:
            R = m[j, :3, :3] @ old[j, :3, :3].T
            pts[name] = (p[j] + R @ (pts[name] - old[j, :3, 3])).tolist()
    return m, row


def fire_chain(q, m, wrist, pole, swivel, elevation):
    C = m[1, :3, :3] @ q.zero[1, :3, :3].T
    neck = m[2, :3, 3]
    r, a, b = q.L[8:11]
    u, v = np.deg2rad([swivel, elevation])
    shoulder = neck + r * (C @ [-np.cos(u) * np.cos(v), np.sin(u) * np.cos(v), np.sin(v)])
    hinge = elbow(shoulder, wrist, a, b, neck + C @ pole)
    chain = np.array([shoulder, hinge, wrist])
    palm = m[11, :3, :3] @ q.zero[11, :3, :3].T @ rot(-90)
    d = limits.articulate(q, C, neck, chain[None], palm)[0]
    m[8:12, :3, :3] = d @ q.zero[8:12, :3, :3]
    m[9:12, :3, 3] = chain


def address(q, c, i, pose, row):
    q.restore("huntingRifle/" + c, i, pose, row)
    phase = {"Raise": (0, 0.23, 0.58, 0.85, 1), "Lower": (1, 0.86, 0.60, 0.26, 0, 0)}
    t = 1 if c == "Fire" else phase[c][i] if c in phase else 0
    retrieve = c == "Idle" and i not in (0, 14)
    extra = 0
    if retrieve:
        extra = [0, 5, 8, 10, 14, 22, 25, 23, 25, 25, 15, 10, 7, 5, 0][i]
    if c == "Dodge":
        extra = [-12, -24, -33, -33, -27, -17, -12, -1][i]
    if c.startswith("Stop"):
        extra = [0, -18, -14, -6][i]
    m, z, tg = stance(
        q, pose, row, -28 * t + extra, offset=np.array([0.035, -0.029, -0.016]) * t, head=0.48 + 0.18 * t
    )
    offset = np.zeros(3)
    if c == "Dodge":
        offset = np.array([-0.027, -0.075, 0.01]) * [0.5, 0.8, 1, 1, 0.65, 0, 0, 0][i]
    if c.startswith("Stop"):
        offset = np.array([-0.027, -0.038, 0.043]) * [0, 1, 0.6, 0.16][i]
    if retrieve:
        offset = (
            np.array([0.026, -0.058, 0.023])
            * [0, 0.1, 0.34, 0.66, 0.9, 1, 1, 1, 1, 1, 0.65, 0.28, 0.12, 0.1, 0][i]
        )
    if c == "Raise" and i == 1:
        offset = np.array([0.0, -0.019, 0.022])
    if np.any(offset):
        z["prop"][:3] = (np.array(z["prop"][:3]) + offset).tolist()
        for k in q.notes:
            z["points"][k] = (np.array(z["points"][k]) + offset).tolist()
        for j in (7, 11):
            tg[j] += offset
    if limits.active(q.tag):
        if c == "Lower" and i == 1:
            solve(q, m, 5, tg[7], [-0.04, -0.091, 0.026], 1, out=0.035, blend_in=0.16)
        elif c == "Lower" and i == 2:
            solve(q, m, 5, tg[7], [-0.026, -0.112, 0.012], -7, out=0.145, blend_in=0.66)
        else:
            solve(q, m, 5, tg[7], np.array([-0.04, -0.094, 0.037]) * t, 7 * t)
        entry = [(-2, -7, -353, 5, -298), (-2, -1, -349, 70, -266), (-2, -1, -351, 112, -248)]
        exit = [(-2, -1, -356, 118, -243), (-2, -1, -364, 97, -249), (-2, 2, -389, 0, -243)]
        firing = [(-5, -1, -348, 77, -259), (-5, 2, -370, 74, -237)] * 3 + [
            (-2, -7, -354, 129, -260),
            (4, -13, -365, 125, -289),
        ]
        yaw, height, *pole = entry[i - 2] if c == "Raise" else exit[i] if c == "Lower" else firing[i]
        fire_chain(q, m, tg[11], np.array(pole) * 0.001, yaw, height)
    else:
        C = m[1, :3, :3] @ q.zero[1, :3, :3].T
        for j in (5, 9):
            arm = q.p[j] - q.p[j - 1]
            rest = C @ (q.home[j] - q.home[j - 1])
            walk = c == "Walk" or c.startswith("Stop") and i == 0
            left = j == 9
            if c in ("Draw", "Unequip") and not (c == "Draw" and i == 8):
                solve(q, m, j, tg[j + 2])
                continue
            delta = rest - arm
            if walk:
                if left:
                    tg[j + 2] -= 0.048 * C[:, 0]
                solve(q, m, j, tg[j + 2], delta + np.array([0.0, 0.0, -0.022]), out=0.135, blend_in=0.93)
            elif left:
                guide = [-0.18, -0.013, -0.065]
                if (
                    c in ("Raise", "Lower")
                    and i in [0, 4, 5]
                    or c == "Idle"
                    and i in [0, 14]
                    or c == "Draw"
                    and i == 8
                    or c.startswith("Stop")
                    and i == 3
                ):
                    guide = [-0.15, 0.051, -0.172]
                if retrieve:
                    guide = [-0.20, -0.045, -0.13]
                if c == "Dodge":
                    guide = [-0.24, 0.03, -0.17]
                solve(q, m, j, tg[j + 2], delta + [0, 0.018, -0.022], guide=guide, blend_in=0.86)
            elif retrieve:
                solve(q, m, j, tg[j + 2], delta, guide=[0.27, 0.052, -0.155], blend_in=0.85)
            else:
                solve(q, m, j, tg[j + 2], out=0.012, blend_in=0.45)
    return m, z


# Additional authored pole controls, independent of heading. Relative
# vectors describe the direction from the chest to the shoulder and
# from the shoulder to the elbow pole. Lengths still come from the rig.
# (yaw adjustment in degrees, rigid carry translation in m, L pole, R pole)
# None retains the solved chain. A zero uses the incoming elbow guide.
POLES = {
    ("Dodge", 0): (0, (-0.037, -0.024, -0.01), (8, 6, 0, 0), (-9, 4, -2, 0)),
    ("Dodge", 1): (0, (-0.037, -0.024, -0.01), (-2, 6, -2, 15), (-9, 4, -2, 0)),
    ("Dodge", 2): (0, (0, -0.024, -0.01), (2, 10, -5, 0), (-9, 4, -2, 0)),
    ("Dodge", 3): (0, (0, -0.024, -0.01), (8, 6, 0, 0), (-9, 4, -2, 0)),
    ("Dodge", 7): (0, (0, -0.024, -0.01), 0, (-9, 4, -2, 0)),
    ("Draw", 3): (0, (0, 0, 0), None, (0, -35, 8, 25)),
    ("Draw", 4): (0, (0, 0, 0), None, (0, -35, 8, 25)),
    ("Draw", 8): (0, (-0.01, 0.023, 0.012), (-6, 12, -8, -13), None),
    ("Idle", 0): (0, (-0.01, 0.023, 0.012), (-6, 12, -8, -13), None),
    ("Idle", 3): (0, (-0.01, -0.012, 0.01), (-9, 4, -2, 0), (-9, 4, -2, 0)),
    ("Idle", 5): (0, (-0.01, -0.012, 0.01), (-2, 6, -2, 15), (-9, 4, -2, 0)),
    ("Idle", 6): (-6, (-0.01, -0.012, 0.01), (-9, 4, -2, 0), (-9, 4, -2, 0)),
    ("Idle", 7): (-6, (-0.01, -0.012, 0.01), (-4, 10, 5, 0), (-9, 4, -2, 0)),
    ("Idle", 8): (-6, (-0.01, -0.012, 0.01), (-4, 10, 5, 0), (-9, 4, -2, 0)),
    ("Idle", 9): (-6, (-0.01, -0.012, 0.01), (-9, 4, -2, 0), (-4, 10, 5, 0)),
    ("Idle", 14): (0, (-0.01, 0.023, 0.012), (-6, 12, -8, -13), None),
    ("Lower", 3): (0, (0, 0, 0), (-8, 10, -8, 0), None),
    ("Lower", 4): (0, (-0.01, 0.023, 0.012), (-6, 12, -8, -13), None),
    ("Lower", 5): (0, (-0.01, 0.023, 0.012), (-6, 12, -8, -13), None),
    ("Raise", 0): (0, (-0.01, 0.023, 0.012), (-6, 12, -8, -13), None),
    ("Raise", 1): (0, (0, 0, 0), (-9, 4, -2, 0), None),
    ("Stop0", 2): (0, (0, 0.028, 0.012), (-9, 4, -2, 0), (-9, 4, -2, 0)),
    ("Stop0", 3): (0, (0, 0, 0), (-8, 10, -8, 0), None),
    ("Stop1", 2): (0, (0, 0.028, 0.012), (-9, 4, -2, 0), (-4, 10, 5, 0)),
    ("Stop1", 3): (0, (0, 0, 0), (-4, 14, 0, -25), None),
    ("Stop2", 0): (0, (0, 0, 0), (-4, 10, 5, 0), None),
    ("Stop2", 2): (0, (-0.03, 0.028, 0.012), (-8, 10, -8, 0), (-4, 14, 0, -25)),
    ("Stop2", 3): (0, (0, 0, 0), (-8, 10, -8, 0), None),
    ("Stop3", 0): (0, (0, 0, 0), (-4, 10, 5, 0), None),
    ("Stop3", 2): (0, (-0.03, 0.028, 0.012), (-9, 4, -2, 0), (-12, 8, 12, 0)),
    ("Stop3", 3): (0, (0, 0, 0), (-4, 14, 0, -25), None),
    ("Stop4", 0): (0, (0, 0, 0), (-4, 10, 5, 0), None),
    ("Stop4", 2): (0, (-0.03, 0.028, 0.012), (-9, 4, -2, 0), (-4, 10, 5, 0)),
    ("Stop4", 3): (0, (0, 0, 0), (-4, 14, 0, -25), None),
    ("Stop5", 2): (0, (0, 0.028, 0.012), (-8, 10, -8, 0), (-9, 4, -2, 0)),
    ("Stop5", 3): (0, (0, 0, 0), (-4, 14, 0, -25), None),
    ("Stop6", 2): (0, (0, 0.028, 0.012), (-8, 10, -8, 0), (-9, 4, -2, 0)),
    ("Stop6", 3): (0, (0, 0, 0), (-4, 14, 0, -25), None),
    ("Stop7", 2): (0, (0, 0.028, 0.012), (2, 10, -5, 0), (-9, 4, -2, 0)),
    ("Stop7", 3): (0, (0, 0, 0), (-4, 14, 0, -25), None),
    ("Unequip", 3): (0, (0, 0, 0), None, (0, -35, 8, 25)),
    ("Unequip", 4): (0, (0, 0, 0), None, (-4, 10, 5, 0)),
    ("Walk", 1): (0, (0, 0, 0), None, (-4, 10, 5, 0)),
    ("Walk", 2): (0, (0, 0, 0), None, (-8, 10, -8, 0)),
}


def gather(q, m, z):
    """Meet both hands at the same chest-relative catch on all eight exits."""
    from rifle_pose import hand_frame

    C = m[1, :3, :3] @ q.zero[1, :3, :3].T
    F = rotation(
        np.array([[0.5228, -0.84352, -0.1231], [0.85221, 0.52063, 0.0518], [0.02039, -0.13199, 0.99104]])
    )
    N = C @ F
    A = m[2, :3, 3] + C @ [0.15812, 0.18417, -0.40964]
    z["prop"] = A.tolist() + N.ravel().tolist()
    for name, v in q.notes.items():
        z["points"][name] = (A + N @ q.prop[2].T @ (v - q.prop[1])).tolist()
    for j, sign in [(9, -1), (5, 1)]:
        x, d = hand_frame(z["rifle_hold"][str(j)], 1.0)
        m[j + 2, :3, :3] = N @ d @ rot(90) @ q.zero[j + 2, :3, :3]
        delta = 0.22 * unit(C @ [sign, -0.04, -0.10]) - (q.p[j] - q.p[j - 1])
        solve(q, m, j, A + N @ x, delta, guide=[sign * 0.18, 0.05, -0.12], blend_in=0.79)


def propose(q, c, i, pose, row):
    m, z = address(q, c, i, pose, row)
    if c.startswith("Stop") and i == 1:
        gather(q, m, z)
    if (c, i) in POLES:
        yaw, step, left, right = POLES[c, i]
        if yaw:
            m[1, :3, :3] = rot(z=yaw) @ m[1, :3, :3]
            for j in [2, 3]:
                m[j, :3, :3] = rot(z=0.53 * yaw) @ m[j, :3, :3]
            m[[2, 3, 4, 8]] = forward(m, q.zero)[[2, 3, 4, 8]]
        if np.any(step):
            z["prop"][:3] = (np.array(z["prop"][:3]) + step).tolist()
            for k in q.notes:
                z["points"][k] = (np.array(z["points"][k]) + step).tolist()
            m[[7, 11], :3, 3] += np.array(step)
        C = m[1, :3, :3] @ q.zero[1, :3, :3].T
        for j, params in [(5, right), (9, left)]:
            if j == 5 and (
                (c == "Idle" and i in (0, 14))
                or (c == "Draw" and i == 8)
                or (c == "Raise" and i == 0)
                or (c == "Lower" and i >= 4)
            ):
                solve(q, m, j, m[j + 2, :3, 3].copy(), out=0.012, blend_in=0.45)
                continue
            if params is None:
                continue
            sign = 1 if j == 5 else -1
            wrist = m[j + 2, :3, 3].copy()
            if params == 0:
                solve(q, m, j, wrist)
                continue
            az, down, pole, arc = params
            volume = 0.79
            if j == 5 and c in ("Draw", "Unequip") and i in (3, 4):
                az, down, pole, arc, volume = 0, -35, 8, 12, 0.6
            if c == "Dodge" and j == 5 and i == 3:
                volume = 0.42
            v = unit(C @ [sign, az * 0.01, -down * 0.01])
            delta = 0.22 * v - (q.p[j] - q.p[j - 1])
            solve(
                q, m, j, wrist, delta, arc=arc, guide=[sign * 0.18, pole * 0.01, -0.12], blend_in=volume
            )
    settle(q, c, i, m)
    return mark(m, z, pose)


def settle(q, c, i, m):
    C = m[1, :3, :3] @ q.zero[1, :3, :3].T
    if (
        (c == "Walk" and i in [3, 4, 5])
        or c.startswith("Stop")
        and i == 0
        and c in ["Stop3", "Stop4", "Stop5"]
    ):
        delta = 0.22 * unit(C @ [1, -0.055, -0.115]) - (q.p[5] - q.p[4])
        solve(q, m, 5, m[7, :3, 3].copy(), delta, guide=[0.18, 0, -0.12], blend_in=0.84)
    if c == "Idle" and i in range(1, 14):
        R = m[7, :3, :3] @ q.zero[7, :3, :3].T
        v = R @ rot(-90)[:, 1]
        d = unit(m[7, :3, 3] - m[6, :3, 3])
        ang = limits.angle(v, d)
        amount = max(0, 1 - 63.0 / max(ang, 1))
        if amount:
            U = blend(np.eye(3), align(v, d), amount)
            step = (np.eye(3) - U) @ (v * 0.122) + [0.008, 0.003, 0.018]
            # Millimetre clearances to the trigger during the inspection.
            trim = {
                2: (-5, -3, -1),
                3: (-5, -2, -2),
                6: (-2, -2, -2),
                7: (-5, -5, -3),
                8: (-10, -8, -1),
                9: (-2, -3, -3),
            }
            step += 0.001 * np.array(trim.get(i, (0, 0, 0)))
            w = m[7, :3, 3] + step
            m[7, :3, :3] = U @ m[7, :3, :3]
            delta = m[5, :3, 3] - m[4, :3, 3] - (q.p[5] - q.p[4])
            guide = C.T @ (m[6, :3, 3] - m[5, :3, 3])
            solve(q, m, 5, w, delta, guide=guide, blend_in=0.8)
    high = limits.active(q.tag)
    ready = (
        (c == "Idle" and i in (0, 14))
        or c == "Draw"
        and i == 8
        or c == "Raise"
        and i == 0
        or c == "Lower"
        and i in [4, 5]
    )
    angles = [0, 0, 0, 0]
    if high:
        # Stay within the calibrated clavicle, hinge-plane and wrist envelopes.
        cap, arm = (0, 4)
        if c == "Fire" and i >= 6:
            cap, arm = [(-6, 3), (-9, 4)][i - 6]
        if c == "Lower":
            cap, arm = [(0, 2), (-9, 0), (-3, 8)][i]
        m[8, :3, :3] = rotate(m[9, :3, 3] - m[8, :3, 3], np.deg2rad(cap)) @ m[8, :3, :3]
        angles = [0, -6, arm, 0]
    if ready:
        angles = [0, 0, -7, 17]
    if c.startswith("Stop") and i > 0:
        angles = [0, 0, 11 if c == "Stop2" else 8, 19]
    if c == "Idle" and i in range(1, 14):
        angles = [0, 0, 10, 17]
    if c == "Dodge":
        angles = [0, 0, 9, 3]
    if c == "Raise" and i == 1:
        angles = [0, 0, 2, 14]
    if c == "Lower" and i == 3:
        angles = [0, 0, 2, 18]
    for j, ang in zip((5, 6, 9, 10), angles):
        if ang:
            m[j, :3, :3] = rotate(m[j + 1, :3, 3] - m[j, :3, 3], np.deg2rad(ang)) @ m[j, :3, :3]
