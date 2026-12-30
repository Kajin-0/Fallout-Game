"""Scoped review pass for the weight-bearing phase of the generic rifle."""

import numpy as np
from scipy.spatial.transform import Rotation

from rig import align, rot, unit
from rifle_pose import arm_matrices, hand_frame
import hands


def weight(key, i):
    action = key.split("/")[-1]
    if action == "Fire":
        return 1.0
    if action == "Raise":
        return (0.0, 0.0, 0.23, 0.64, 0.91)[i]
    if action == "Lower":
        return (0.93, 0.64, 0.24, 0.0, 0.0, 0.0)[i]
    return 0.0


def rotate(axis, angle):
    return Rotation.from_rotvec(unit(axis) * angle).as_matrix()


def blend(a, b, t):
    return Rotation.from_rotvec(Rotation.from_matrix(b @ a.T).as_rotvec() * t).as_matrix() @ a


def elbow(base, end, a, b, guide):
    axis = unit(end - base)
    length = np.linalg.norm(end - base)
    if not abs(a - b) < length < a + b:
        raise ValueError("Link reach exceeded", length, a + b)
    along = (a * a - b * b + length * length) / (2 * length)
    normal = hands.plane(guide - base, axis)
    return base + along * axis + normal * np.sqrt(max(0.0, a * a - along * along))


def ground(q, m, t):
    # Carry the pelvis forward. Solve both knees back to the planted ankles.
    p = q.p
    yaw = rot(z=2.4 * t)
    step = np.array([-0.004, 0.034, 0.006]) * t
    for j in (0, 1, 12, 16):
        m[j, :3, 3] = p[0] + step + yaw @ (p[j] - p[0])
    m[0, :3, :3] = yaw @ m[0, :3, :3]
    for j in (12, 16):
        hip = m[j, :3, 3]
        ankle = p[j + 2]
        direction = unit(ankle - hip)
        # Turn the left patella toward the line of travel with the femur.
        angle = np.deg2rad((4.5 if j == 16 else 0) * t)
        pole = hip + rotate(direction, angle) @ (p[j + 1] - p[j])
        knee = elbow(hip, ankle, *q.L[j : j + 2], pole)
        m[j + 1, :3, 3] = knee
        upper = align(p[j + 1] - p[j], knee - hip)
        lower = align(p[j + 2] - p[j + 1], ankle - knee)
        m[j, :3, :3] = rotate(knee - hip, angle) @ upper @ m[j, :3, :3]
        m[j + 1, :3, :3] = rotate(ankle - knee, 0.45 * angle) @ lower @ m[j + 1, :3, :3]


def thorax(q, m, t):
    p = q.p
    spine = p[2] - p[1]
    turn = rot(z=12 * t)
    direct = unit(turn @ spine)
    upright = unit(np.array([0.007, 0.044, 1.0]))
    R = align(direct, unit((1 - t) * direct + t * upright)) @ turn
    neck = m[1, :3, 3] + R @ spine
    m[1, :3, :3] = R @ m[1, :3, :3]
    m[2, :3, :3] = blend(np.eye(3), R, 0.42) @ m[2, :3, :3]
    m[3, :3, 3] = neck + blend(np.eye(3), R, 0.42) @ (p[3] - p[2])
    for j in (2, 4, 8):
        m[j, :3, 3] = neck
    return neck


def support(q, shoulder, hinge, wrist, frame, t):
    # Transport one elbow fold axis along the upper arm and the forearm.
    u = unit(hinge - shoulder)
    f = unit(wrist - hinge)
    home = q.home
    a = unit(home[10] - home[9])
    b = unit(home[11] - home[10])
    normal = unit(np.cross(u, f))
    rest = unit(np.cross(a, b))
    hinge_arm = hands.frame(u, normal) @ hands.frame(a, rest).T
    before = align(q.p[10] - q.p[9], u) @ q.d[9]
    upper = blend(before, hinge_arm, 0.52 * t)
    transported = align(u, f) @ upper @ align(b, a)
    palm = frame @ rot(90)
    palm = align(palm @ b, f) @ palm
    start = align(q.p[11] - q.p[10], f) @ q.d[10]
    return upper, blend(start, blend(transported, palm, 0.48), t)


def adjust_stance(q, key, index, pose, row, surface=None):
    from props import model
    from surface import Surface, crossings

    t = weight(key, index)
    if not t:
        return pose, row
    q.restore(key, index, pose, row)
    m = q.stored.copy()
    s = t * ((0.50 * t) if q.power else 1.0)
    ground(q, m, s)
    neck = thorax(q, m, s)
    # Recover with the stock a little higher. The muzzle remains the pivot.
    _, o, F = q.prop
    recovery = (
        (1.0 if index == 6 else 0.6 if index == 7 else 0.0)
        if key.endswith("/Fire")
        else 0.45 if key.endswith("/Lower") else 0.0
    )
    pivot = q.notes["muzzle"]
    turn = F @ rot(x=-(1.4 + 2.3 * recovery) * s, z=-0.55 * s) @ F.T
    center = pivot + turn @ (o - pivot)
    basis = turn @ F
    points = dict(row["points"])
    for tag, pt in q.notes.items():
        points[tag] = (pivot + turn @ (pt - pivot)).tolist()
    holds = dict(q.rifle_hold)
    if holds["9"][0] != "cradle" or holds["9"][2] != 362:
        raise ValueError("Expected the registered fore-end hold")
    holds["9"] = ["support", holds["9"][1], s * (0.40 + 0.30 * recovery)]
    v, faces, _ = model("huntingRifle")
    weapon = (v @ basis.T + center)[faces]
    parts = (surface or Surface(q)).parts
    for j in (5, 9):
        spec = holds[str(j)]
        local, axes = hand_frame(spec, hands.size(q.name))
        wrist, frame = center + basis @ local, basis @ axes
        old = q.p[j] - q.p[j - 1]
        if j == 5:
            goal = rot(z=3 * s) @ old
        else:
            # Orient the socket from the ribcage. Advance the clavicle
            # around the chest only as far as required by the reach.
            thoracic = m[1, :3, :3] @ q.zero[1, :3, :3].T
            side = thoracic @ (q.home[9] - q.home[8])
            toward = rot(z=-20, y=-13) @ side
            goal = unit((1 - s) * old + s * toward) * np.linalg.norm(old)
        a, b = q.L[j : j + 2]
        radius = np.linalg.norm(goal)
        reach = wrist - neck
        axis = unit(reach)
        # Leave a bend in the support elbow through recovery.
        reserve = 0.015 + s * (0.025 - 0.009 * recovery) if j == 9 else 0.015
        along = max(
            goal @ axis,
            (reach @ reach + radius**2 - (a + b - reserve) ** 2) / (2 * np.linalg.norm(reach)),
        )
        if along >= radius:
            raise ValueError((q.name, key, index, j, "clavicle reach"))
        socket = along * axis + np.sqrt(radius**2 - along**2) * hands.plane(goal, axis)
        shoulder = neck + socket
        pole = q.p[j + 1] + (shoulder - q.p[j]) * 0.45
        if j == 9:
            pole += np.array([-0.17, 0.024, -0.094]) * s
        hinge = elbow(shoulder, wrist, a, b, pole)
        # Preserve both sockets. Find the closest free elbow on the
        # hinge circle when clothing would catch the stock or torso.
        saved = q.stored
        best = float("inf")
        for delta in range(0, 33, 3):
            for angle in ((delta, -delta) if delta else (0,)):
                turn_elbow = rotate(wrist - shoulder, np.deg2rad(angle))
                chain = np.array([shoulder, shoulder + turn_elbow @ (hinge - shoulder), wrist])
                arm = arm_matrices(q, j, chain, frame, False)
                arm[0, :3, 3] = neck
                arm[0, :3, :3] = align(old, socket) @ saved[j - 1, :3, :3]
                if j == 9:
                    arm[1:3, :3, :3] = np.array(support(q, *chain, frame, s)) @ q.zero[j : j + 2, :3, :3]
                m[j - 1 : j + 3] = arm
                q.stored = m
                try:
                    body = q.skin()
                finally:
                    q.stored = saved
                sleeve = body[parts["forearmR" if j == 5 else "forearmL"]]
                hits = (crossings(sleeve, weapon) >= 0).sum() + (
                    crossings(sleeve, body[parts["chest"]]) >= 0
                ).sum()
                if hits < best:
                    best, pick = hits, arm
                if not best:
                    break
            if not best:
                break
        m[j - 1 : j + 3] = pick
    return m, dict(
        row,
        prop=center.tolist() + basis.ravel().tolist(),
        points=points,
        rifle_support=t,
        rifle_hold=holds,
    )
