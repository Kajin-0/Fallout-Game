"""Left support-arm limits for the registered generic rifle firing sequence.

All vectors are world-space unless expressed in the chest or joint frame.
Use actual bind segments, including their rest bend. The registered male
and shell banks have distinct rest planes and different reach envelopes.
Angles are degrees. This is a pose envelope for this action and rig only.
"""

import numpy as np
from rig import rot


def active(tag):
    action = tag.split("/")[-1]
    return action.startswith("Fire") or action in (
        "Raise2",
        "Raise3",
        "Raise4",
        "Lower0",
        "Lower1",
        "Lower2",
    )


def dot(a, b):
    return np.sum(a * b, axis=-1)


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def plane(a, b):
    return unit(a - dot(a, b)[..., None] * b)


def mv(r, x):
    return (r @ x[..., None])[..., 0]


def tr(r):
    return r.swapaxes(-1, -2)


def angle(x, y):
    return np.degrees(np.arccos(np.clip(dot(x, y), -1, 1)))


def signed(x, y, n):
    return np.degrees(np.arctan2(dot(n, np.cross(x, y)), dot(x, y)))


def spin(v, n, degrees):
    x = np.radians(np.asarray(degrees))[..., None]
    return v * np.cos(x) + np.cross(n, v) * np.sin(x) + n * dot(n, v)[..., None] * (1 - np.cos(x))


def transport(a, b, x):
    # Shortest arc transport, excluding antipodes by the swing limits.
    v = np.cross(a, b)
    return x + np.cross(v, x) + np.cross(v, np.cross(v, x)) / np.maximum(1 + dot(a, b)[..., None], 1e-9)


def frame(y, x):
    lateral = plane(x, y)
    return np.stack((lateral, y, np.cross(lateral, y)), axis=-1)


def calibration(q):
    r, a, b = unit(np.diff(q.home[8:12], axis=0))
    # Median signed bind-plane offsets on registered Raise/Fire/Lower,
    # measured before the grip refit (15-18 degrees on standard rigs).
    return r, a, b, unit(np.cross(a, b)), (27 if q.power else 16)


def articulate(q, chest, root, chains, palm):
    """Turn the upper arm about its own axis until the elbow folds in its
    calibrated plane. Distribute pronation along the forearm to the palm."""
    r, a, b, n, offset = calibration(q)
    s, u, f = unit(
        np.diff(np.concatenate((np.broadcast_to(root, (len(chains), 1, 3)), chains), axis=1), axis=1)
    ).transpose(1, 0, 2)
    normal = unit(np.cross(u, f))
    lateral = np.array([1.0, 0.0, 0.0])
    side = plane(np.array([0.0, 0.0, 1.0]), r)
    clav = frame(s, transport(chest @ r, s, chest @ side)) @ frame(r, side).T
    upper = frame(u, spin(normal, u, -offset)) @ frame(a, n).T
    radial = plane(lateral, b)
    start = transport(u, f, mv(upper, transport(b, a, radial)))
    end = transport(palm[:, 1], f, palm[:, 0])
    roll = signed(start, end, f)
    fore = frame(f, spin(start, f, 0.88 * roll)) @ frame(b, radial).T
    return np.stack((clav, upper, fore, np.broadcast_to(palm @ rot(90), fore.shape)), axis=1)


def metrics(q, C, points, d):
    """Recompute from actual transforms. Neither the hold label nor IK
    construction is evidence that a stored pose satisfies the limits."""
    r, a, b, n, offset = calibration(q)
    L, U, D, H = d.transpose(1, 0, 2, 3)
    raw = np.diff(points, axis=1)
    s, u, f = unit(raw).transpose(1, 0, 2)
    x = np.array([1.0, 0.0, 0.0])
    z = np.array([0.0, 0.0, 1.0])
    normal = unit(np.cross(u, f))
    palm = H @ rot(-90)
    side = plane(x, a)

    def twist(P):
        return signed(transport(mv(P, a), u, mv(P, side)), mv(U, side), u)

    radius = plane(x, b)
    start = transport(u, f, mv(U, transport(b, a, radius)))
    end = transport(palm[:, :, 1], f, palm[:, :, 0])
    hinge = spin(mv(U, n), u, offset)
    chest = mv(tr(C), u)

    def tilt(v):
        return np.degrees(np.arcsin(np.clip(v, -1, 1)))

    return dict(
        length_mm=np.max(abs(np.linalg.norm(raw, axis=2) - q.L[8:11]), axis=1) * 1000,
        axis_deg=np.maximum.reduce([angle(mv(L, r), s), angle(mv(U, a), u), angle(mv(D, b), f)]),
        clavicle=angle(mv(C, r), s),
        elevation=tilt(dot(s, mv(C, z))),
        clavicle_roll=signed(transport(mv(C, r), s, mv(C, plane(z, r))), mv(L, plane(z, r)), s),
        chest_swing=angle(mv(C, a), u),
        socket_swing=angle(mv(L, a), u),
        chest_twist=twist(C),
        socket_twist=twist(L),
        upper_forward=chest[:, 1],
        upper_inward=chest[:, 0],
        flexion=signed(u, f, hinge),
        plane_error=signed(hinge, normal, u),
        bend_side=dot(normal, mv(C, x)),
        roll=signed(start, mv(D, radius), f),
        wrist_spin=signed(mv(D, radius), end, f),
        wrist=angle(f, palm[:, :, 1]),
        wrist_flex=tilt(dot(f, palm[:, :, 0])),
        wrist_side=tilt(dot(f, palm[:, :, 2])),
    )


def bounds(q):
    # In the registered banks shell elevation is higher and the shorter
    # links require more forward swing. Reserve clearance for the rigid
    # prop and the entry/exit keys, never a full turn of any joint.
    heavy = q.power
    return dict(
        length_mm=(0, 0.15),
        axis_deg=(0, 0.12),
        clavicle=(0, 37 if heavy else 32),
        elevation=(-14, 8),
        clavicle_roll=(-14, 14),
        chest_swing=(0, 86 if heavy else 61),
        socket_swing=(0, 80 if heavy else 59),
        chest_twist=(-76, 12),
        socket_twist=(-92, 8),
        upper_forward=(-0.22, 1),
        upper_inward=(-0.84, 0.27),
        flexion=(26 if heavy else 32, 108),
        plane_error=(-11, 11),
        bend_side=(0.38, 1),
        roll=(-83, 48),
        wrist_spin=(-13, 13),
        wrist=(0, 42),
        wrist_flex=(-39, 36),
        wrist_side=(-25, 24),
    )


def allowed(q, data):
    return np.logical_and.reduce(
        [np.isfinite(data[k]) & (data[k] >= lo) & (data[k] <= hi) for k, (lo, hi) in bounds(q).items()]
    )


def local_turns(q, C, d, previous):
    def relative(t, r):
        return tr(np.concatenate((t[:, None], r[:, :-1]), axis=1)) @ r

    old = previous[:, :3, :3] @ tr(q.zero[:, :3, :3])
    before = relative(old[None, 1], old[None, 8:12])
    after = relative(np.broadcast_to(C, (len(d), 3, 3)), d)
    return np.degrees(np.arccos(np.clip(((before * after).sum((2, 3)) - 1) / 2, -1, 1)))


def audit(q, m, previous=None):
    if not np.isfinite(m).all():
        raise ValueError("Nonfinite control")
    d = m[:, :3, :3] @ tr(q.zero[:, :3, :3])
    axes = d[[1, 8, 9, 10, 11]]
    if not np.allclose(tr(axes) @ axes, np.eye(3), atol=2e-5) or np.any(np.linalg.det(axes) < 0):
        raise ValueError("Left arm is not a proper rotation")
    if np.linalg.norm(m[8, :3, 3] - m[2, :3, 3]) > 0.00015:
        raise ValueError("Detached clavicle")
    data = metrics(q, d[1], m[None, 8:12, :3, 3].astype(float), d[None, 8:12])
    if not allowed(q, data)[0]:
        raise ValueError(
            {k: float(data[k][0]) for k, (a, b) in bounds(q).items() if not a <= data[k][0] <= b}
        )
    if previous is not None:
        turns = local_turns(q, d[1], d[None, 8:12], previous)[0]
        if not np.isfinite(turns).all() or np.any(turns > STEP):
            raise ValueError(("Discontinuous support arm", turns))
    return {k: float(v[0]) for k, v in data.items()}


STEP = np.array([25, 44, 52, 46])


def options(q, m, wrist, palm, previous):
    """Sample socket and elbow arcs in the ribcage frame. No angle
    scores or clearance ranks are formed for excluded solutions."""
    C = m[1, :3, :3] @ q.zero[1, :3, :3].T
    for basis in (C, palm):
        if not np.allclose(basis.T @ basis, np.eye(3), atol=2e-5) or np.linalg.det(basis) < 0:
            return None
    neck = m[2, :3, 3]
    l, a, b = q.L[8:11]
    yaw, down = np.radians(np.mgrid[-5:30:3, -5:15:3].reshape(2, -1))
    socket = np.stack((-np.cos(yaw) * np.cos(down), np.sin(yaw) * np.cos(down), -np.sin(down)), axis=1)
    shoulder = neck + l * (socket @ C.T)
    reach = np.linalg.norm(wrist - shoulder, axis=1)
    ok = (reach < a + b) & (reach > abs(a - b))
    shoulder = shoulder[ok]
    reach = reach[ok]
    if not len(shoulder):
        return None
    along = (a * a - b * b + reach * reach) / (2 * reach)
    axis = unit(wrist - shoulder)
    normal = plane(C[:, 0], axis)
    # Rotate around the reach axis, keeping both bone lengths fixed.
    pole = spin(np.cross(axis, normal)[:, None], axis[:, None], np.arange(-68, 69, 4))
    hinge = (
        shoulder[:, None]
        + (along[:, None] * axis)[:, None]
        + np.sqrt(np.maximum(0, a * a - along**2))[:, None, None] * pole
    )
    chain = np.stack(
        (np.broadcast_to(shoulder[:, None], hinge.shape), hinge, np.broadcast_to(wrist, hinge.shape)),
        axis=2,
    ).reshape(-1, 3, 3)
    d = articulate(q, C, neck, chain, palm)
    points = np.concatenate((np.broadcast_to(neck, (len(d), 1, 3)), chain), axis=1)
    data = metrics(q, C, points, d)
    ok = allowed(q, data)
    if previous is not None:
        turns = local_turns(q, C, d, previous)
        ok &= (turns <= STEP).all(1)
    if not ok.any():
        return None
    data = {k: v[ok] for k, v in data.items()}
    chain = chain[ok]
    # Stay near the approved arm path. Penalize roll and bent wrists
    # only within the feasible set.
    score = ((data["flexion"] - (46 if q.power else 65)) / 32) ** 2
    score += ((data["clavicle"] - (25 if q.power else 18)) / 17) ** 2
    score += ((data["elevation"] + 7) / 9) ** 2
    score += ((data["chest_twist"] + 36) / 42) ** 2 + (data["wrist"] / 34) ** 2 + (data["roll"] / 78) ** 2
    score += np.sum((chain[:, 1] - q.p[10]) ** 2, axis=1) / 0.16**2
    if previous is not None and not q.tag.startswith("huntingRifle/Fire"):
        score += 0.4 * np.sum((turns[ok] / STEP) ** 2, axis=1)
    return chain[np.argsort(score, kind="stable")]


def joins(q, takes):
    """Check directed joins including the skipped burst keys on single."""
    for c, i, k, j in [
        ("Raise", 4, "Fire", 0),
        ("Fire", 1, "Fire", 6),
        ("Fire", 7, "Lower", 0),
        ("Raise", 4, "Lower", 0),
        ("Lower", 2, "Lower", 3),
    ]:
        start = takes.get("huntingRifle/" + c)
        end = takes.get("huntingRifle/" + k)
        if start is None or end is None:
            continue
        before = start[i][0]
        m = end[j][0]
        d = m[:, :3, :3] @ tr(q.zero[:, :3, :3])
        turns = local_turns(q, d[1], d[None, 8:12], before)[0]
        if not np.isfinite(turns).all() or np.any(turns > STEP):
            raise ValueError((q.name, c, i, k, j, "support join", turns))
