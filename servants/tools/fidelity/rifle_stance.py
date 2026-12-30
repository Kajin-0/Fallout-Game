"""Scoped review pass for the weight-bearing phase of the generic rifle."""

import numpy as np
from scipy.spatial.transform import Rotation

from rig import align, rot, unit
from rifle_pose import arm_matrices, hand_frame, swivel, probe_chains
import rifle_limits as limits
from rifle_envelope import measure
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


def adjust_stance(q, key, index, pose, row, surface=None, previous=None):

    t = weight(key, index)
    if not t:
        return pose, row
    q.restore(key, index, pose, row)
    # Retry the entire chain at each placement. Never relax joint limits.
    for lean, pitch, yaw in [(0, 0, 0), (1, 1, 1), (2, 2, 2), (4, 2, 2), (6, 3, 2), (7, 4, 3), (9, 4, 4)]:
        result = attempt(q, key, index, row, t, surface, previous, lean, pitch, yaw)
        if result is not None:
            return result
    raise ValueError((q.name, key, index, "No safe firing stance"))


def attempt(q, key, index, row, t, surface, previous, lean, pitch, yaw):
    from props import model
    from surface import Surface, crossings

    m = q.stored.copy()
    s = t * ((0.50 * t) if q.power else 1.0)
    ground(q, m, s)
    neck = thorax(q, m, s)
    if lean:
        forward = rot(x=-lean)
        for j in (2, 3, 4, 8):
            m[j, :3, 3] = m[1, :3, 3] + forward @ (m[j, :3, 3] - m[1, :3, 3])
        m[1, :3, :3] = forward @ m[1, :3, :3]
        neck = m[2, :3, 3]
    # Recover with the stock a little higher. The muzzle remains the pivot.
    _, o, F = q.prop
    recovery = (
        (1.0 if index == 6 else 0.6 if index == 7 else 0.0)
        if key.endswith("/Fire")
        else 0.45 if key.endswith("/Lower") else 0.0
    )
    pivot = q.notes["muzzle"]
    turn = F @ rot(x=-(1.4 + 2.3 * recovery) * s - pitch, z=-0.55 * s - yaw) @ F.T
    center = pivot + turn @ (o - pivot)
    basis = turn @ F
    points = dict(row["points"])
    for tag in ("butt", "grip", "mount", "muzzle", "support", "tip"):
        if tag in q.notes:
            points[tag] = (pivot + turn @ (q.notes[tag] - pivot)).tolist()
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
        if j == 9:
            saved, old_blend = q.stored, q.support_blend
            q.stored = m
            q.support_blend = t if q.ease_yoke else 0
            try:
                chains = swivel(q, 9, wrist, frame, hold="support", previous=previous)
                for chain in probe_chains(chains, None):
                    m[8:12] = arm_matrices(q, 9, chain, frame, False)
                    limits.audit(q, m, previous)
                    body = q.deform()[q.source.body]
                    if not measure(q, m, body)[0]:
                        continue
                    sleeve = body[parts["forearmL"]]
                    if (crossings(sleeve, weapon) >= 0).any() or (
                        crossings(sleeve, body[parts["chest"]]) >= 0
                    ).any():
                        continue
                    if (crossings(weapon, body[parts["chest"]]) >= 0).any():
                        return None
                    break
                else:
                    return None
            finally:
                q.stored, q.support_blend = saved, old_blend
            continue
        old = q.p[j] - q.p[j - 1]
        goal = rot(z=3 * s) @ old
        a, b = q.L[j : j + 2]
        radius = np.linalg.norm(goal)
        reach = wrist - neck
        axis = unit(reach)
        reserve = 0.015
        along = max(
            goal @ axis,
            (reach @ reach + radius**2 - (a + b - reserve) ** 2) / (2 * np.linalg.norm(reach)),
        )
        if along >= radius:
            return None
        socket = along * axis + np.sqrt(radius**2 - along**2) * hands.plane(goal, axis)
        shoulder = neck + socket
        pole = q.p[j + 1] + (shoulder - q.p[j]) * 0.45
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
        if best:
            return None
        m[j - 1 : j + 3] = pick
    # The old rigid adjustment moved body annotations with the weapon.
    # These markers must come from the solved chain and actual palm frame.
    for tag, j in dict(
        belt=0, handA=7, handB=11, elbow5=6, elbow9=10, kneeA=13, kneeB=17, bootA=14, bootB=18
    ).items():
        points[tag] = m[j, :3, 3].tolist()
    for j, side in [(5, 1), (9, -1)]:
        frame = m[j + 2, :3, :3] @ q.zero[j + 2, :3, :3].T @ rot(-90)
        points["palm" + str(j)] = (m[j + 2, :3, 3] - side * 0.046 * frame[:, 0]).tolist()
        points["thumb" + str(j)] = (m[j + 2, :3, 3] + 0.055 * frame[:, 2]).tolist()
    return m, dict(
        row,
        prop=center.tolist() + basis.ravel().tolist(),
        points=points,
        rifle_support=t,
        rifle_placement=[lean, pitch, yaw],
        rifle_hold=holds,
    )
