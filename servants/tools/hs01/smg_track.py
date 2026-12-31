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
