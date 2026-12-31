"""Deterministic socket and inspection playback, separate from body fitting."""

import numpy as np
from scipy.spatial.transform import Rotation

from smg_grip import digit_columns, socket


def finger_track(mo, x, rows, grip, integral=False):
    x = x.copy()
    for i, row in enumerate(rows):
        for j, side in enumerate("RL"):
            ids = digit_columns(mo, side)
            hand = row.get("hands", ["rest", "rest"])[j]
            if not j and row.get("prop") is not None:
                x[i, ids] = grip[6:]
                continue
            curl = (
                1.0
                if hand.startswith("trigger")
                else 0.32
                if hand == "loose"
                else 0.16
                if hand == "rest"
                else 0.0
            )
            pose = np.array([4, 33, 15, 12] + [17, 28, 17, 0] * 4) * curl
            if hand == "spread":
                pose[7::4] = [7, 1, -2, -8]
            if side == "L" and hand.startswith("trigger"):
                pose = np.array([2, 24, 11, 10] + [12, 22, 15, 0] * 4)
            x[i, ids] = pose * (0.53 if integral else 1)
    return x


def hold(p, a, grip):
    t, r = socket(grip)
    return p[20] + a[20] @ t, a[20] @ r


def pose(t, r):
    if abs(np.linalg.det(r) - 1) > 1.0e-5 or np.max(abs(r.T @ r - np.eye(3))) > 1.0e-5:
        raise ValueError("Non-rigid part")
    return np.r_[t, r.ravel()]


def interpolate(A, B, t):
    r = A[3:].reshape(3, 3)
    v = Rotation.from_matrix(B[3:].reshape(3, 3) @ r.T).as_rotvec()
    return pose(
        (1 - t) * A[:3] + t * B[:3], Rotation.from_rotvec(t * v).as_matrix() @ r
    )


def actions(tags):
    for tag, n in tags.items():
        for i in range(n - 1):
            if tag == "React" and n == 12 and i == 5:
                continue
            yield tag, i, tag, i + 1, "within"
        if tag in ("Walk", "Run"):
            yield tag, n - 1, tag, 0, "wrap"
    pairs = [
        ("Equip", "Idle"),
        ("Idle", "Walk"),
        ("Idle", "Inspect"),
        ("Inspect", "Idle"),
        ("Idle", "Unequip"),
        ("Idle", "Raise"),
        ("Raise", "Fire"),
        ("Fire", "Lower"),
        ("Idle", "RaiseHigh"),
        ("RaiseHigh", "FireHigh"),
        ("FireHigh", "Lower"),
        ("Lower", "Idle"),
        ("Raise", "Snap"),
        ("Snap", "Lower"),
        ("RaiseHigh", "SnapHigh"),
        ("SnapHigh", "Lower"),
        ("Idle", "Dodge"),
        ("Dodge", "Idle"),
        ("Idle", "Run"),
    ]
    for u, v in pairs:
        if u in tags and v in tags:
            yield u, tags[u] - 1, v, 0, "join"
    for i in range(8):
        name = "Stop" + str(i)
        if name in tags:
            yield "Walk", i, name, 0, "branch"
            yield name, tags[name] - 1, "Idle", 0, "join"


def flank(mo, x, rows, grip, vertices, wide):
    """At low carry, choose smallest legal extra shoulder abduction clearing hip proxy."""
    key = list(mo.rest).index("shoulderOut.R")
    y = np.repeat(x[:, None], 10, axis=1)
    steps = np.arange(10) * 1.6
    y[:, :, key] += steps
    y = y.reshape(-1, x.shape[1])
    allowed = mo.inspect(dict(zip(mo.rest, y.T)))[0]
    y[~allowed] = np.repeat(x, 10, axis=0)[~allowed]
    p, b = mo.evaluate(dict(zip(mo.rest, y.T)))[:2]
    t, r = socket(grip)
    prop = (vertices @ r.T + t) @ b[:, 20].transpose(0, 2, 1) + p[:, 20, None]
    rot = b[:, 1] @ mo.rig.A[1].T
    rel = (prop - p[:, 1, None]) @ rot
    gap = (
        np.where(
            (rel[:, :, 2] < 0.135)
            & (rel[:, :, 2] > -0.52)
            & (abs(rel[:, :, 1]) < 0.205),
            rel[:, :, 0] - (0.366 if wide else 0.31),
            1.0,
        )
        .min(1)
        .reshape(len(x), -1)
    )
    idx = (np.minimum(gap, 0) - steps * 0.001).argmax(1)
    idx[[row.get("prop") is None for row in rows]] = 0
    return y.reshape(len(x), -1, x.shape[1])[np.arange(len(x)), idx]


def support_contact(motion, values, poses, clouds, clearance=0.0017):
    """Offhand IK at magazine handoffs. Fit the gripping side to a supporting plane.
    An eccentric magazine can change orientation without dragging the hand around
    the spin axis. Each input cloud is the actual articulated hand in wrist space.
    """
    from smg_body import project

    cols = [
        j
        for j, k in enumerate(motion.rest)
        if k.endswith(".L")
        and k.split(".")[0]
        in (
            "shoulderFlex",
            "shoulderOut",
            "armTurn",
            "shrug",
            "protract",
            "elbow",
            "pronate",
            "wristFlex",
            "radial",
        )
    ]
    lo, hi = np.array([v[:2] for v in motion.rules.values()]).T
    lo[cols[5]] = 10
    starts = values.copy()

    def fk(x):
        return motion.evaluate(dict(zip(motion.rest, x.T)))[:2]

    x = starts.copy()
    for iteration in range(15):
        samples = np.repeat(x[:, None], len(cols) + 1, axis=1)
        samples[:, 1:, cols] += np.eye(len(cols)) * 0.06
        samples = samples.reshape(-1, 93)
        ok = motion.inspect(dict(zip(motion.rest, samples.T)))[0]
        samples[~ok] = np.repeat(x, len(cols) + 1, axis=0)[~ok]
        u, b = fk(samples)
        u = u[:, 52].reshape(len(x), -1, 3)
        b = b[:, 52].reshape(len(x), -1, 3, 3)
        for i, ((center, R, n, offset), cloud) in enumerate(zip(poses, clouds)):
            local = cloud @ b[i].transpose(0, 2, 1) + u[i, :, None, :] - center
            gap = (local @ n).min(1) - offset
            # Preserve tangential wrist placement, allow the digits to roll.
            diff = (u[i] - u[i, 0]) * 0.22
            res = np.c_[gap - clearance, diff, b[i].reshape(-1, 9) * 0.012]
            J = (res[1:] - res[:1]) / 0.06
            error = np.r_[res[0, 0], np.zeros(12)]
            reg = np.eye(len(cols)) * (0.00044**2)
            step = np.linalg.solve(
                J @ J.T + reg, -J @ error - reg @ (x[i, cols] - starts[i, cols])
            )
            x[i, cols] += np.clip(step, -4, 4) * 0.86
        x = project(motion, starts, np.clip(x, lo, hi))
    return x


def inspection_corridor(motion, x, prop, grip, armored=False, deep=False):
    """Open a narrow lateral path for low carry and anterior path for a bulky coat."""
    from smg_body import project

    x = x.copy()
    low = flank(motion, x, [{"prop": True} for _ in x], grip, prop, armored)
    x[[0, 1, 15]] = low[[0, 1, 15]]
    y = x.copy()
    if deep:
        advance = np.array([0, 3, 8, 11, 5, 2, 0, 0, 0, 0, 0, 4, 11, 8, 8, 3])
        y[:, 19] += advance
        y[:, list(motion.rest).index("shoulderFlex.L")] += 0.75 * advance
    return project(motion, x, y)
