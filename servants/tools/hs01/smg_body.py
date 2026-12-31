"""Native-surface HS01 review. Body targets are always upstream of prop fitting."""

from copy import deepcopy

import numpy as np

from motion import FINGERS

JOINTS = [1, 4, 8, 11, 12, 14, 17, 20, 44, 46, 49, 52, 37, 40, 42, 43, 69, 72, 74, 75]
COARSE = [0, 1, 1, 2, 1, 11, 12, 14, 1, 6, 7, 13, 8, 9, 10, 10, 3, 4, 5, 5]
WORK = [0, 1, 1, 2, 14, 15, 16, 17, 6, 7, 8, 9, 11, 12, 13, 13, 3, 4, 5, 5]


def retie(source, pivots, hand_scale=1.0):
    """Keep calibrated rotation frames and move joint centres to native anatomy."""
    rig = deepcopy(source)
    p = rig.points
    old = p.copy()
    p[[1, 11]] = pivots[[0, 3]]
    for i in range(2, 11):
        u = (old[i, 2] - old[1, 2]) / (old[11, 2] - old[1, 2])
        p[i] += (1 - u) * (p[1] - old[1]) + u * (p[11] - old[11])
    for side in (0, 1):
        b = 32 * side
        for j in [5, 6, 7, 12, 13, 14, 15]:
            p[JOINTS[j] + b] = pivots[j + side * 4]
        p[12 + b] += p[8] - old[8]
        p[13 + b] += p[14 + b] - old[14 + b]
        for first, last in ((14, 17), (17, 20), (37, 40), (40, 42)):
            p[first + b : last + b + 1] = np.linspace(
                p[first + b], p[last + b], last - first + 1
            )
        s = slice(21 + b, 37 + b)
        p[s] = p[20 + b] + (old[s] - old[20 + b]) * hand_scale
    rig.offset[1:] = np.einsum(
        "nji,nj->ni", rig.A[rig.parent[1:]], p[1:] - p[rig.parent[1:]]
    )
    return rig


def native_tracks(pose, anchors, source):
    coarse = len(anchors) == 15
    mapping = COARSE if coarse else WORK
    turns = pose
    if coarse:
        turns = turns[:, list(range(13)) + [7, 12]]
    turns = turns[:, mapping]
    pivots = anchors[mapping].copy()
    for start, ankle in ((14, 42), (18, 74)):
        pivots[start + 1] += source.points[ankle + 1] - source.points[ankle]
    turns[:, :, :3, 3] += np.einsum("nfij,fj->nfi", turns[:, :, :3, :3], pivots)
    return turns, pivots


def solve_body(motion, matrices, neutral):
    mo = motion
    rig = mo.rig
    m = np.asarray(matrices, dtype=float)
    if m.ndim != 4 or m.shape[1:] != (20, 4, 4) or (not len(m)):
        raise ValueError("Expected a nonempty 20-control reference take")
    if not np.isfinite(m).all():
        raise ValueError("Invalid motion reference")
    keys = list(mo.rest)
    ix = keys.index
    cols = [
        j
        for j, k in enumerate(keys)
        if not any(
            k.startswith(x) for x in (*FINGERS, "thumb", "cup", "oppose", "shinTurn")
        )
    ]

    def controls(x):
        return dict(zip(keys, x.T))

    n = len(m)
    target = m[:, :, :3, 3]
    axes = m[:, :, :3, :3] @ neutral[:, :3, :3].transpose(0, 2, 1)
    # Source channels mapped to the fitted shoulder, hinge and wrist landmarks.
    sel = [1, 4, 8, 11, 12, 14, 17, 20, 44, 46, 49, 52, 37, 40, 42, 43, 69, 72, 74, 75]
    pos = [0, 3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]
    orient = [0, 1, 3, 5, 6, 7, 9, 10, 11, 14, 18]
    x = np.tile(list(mo.rest.values()), (n, 1)).astype(float)
    x[:, 1:4] = target[:, 0] - rig.points[1]
    flex = []
    for a in ["R", "L"]:
        i = 5 if a == "R" else 9
        v, w = np.diff(target[:, i : i + 3], axis=1).transpose(1, 0, 2)
        e = np.degrees(
            np.arctan2(np.linalg.norm(np.cross(v, w), axis=1), (v * w).sum(1))
        )
        x[:, ix("elbow." + a)] = np.clip(e, 12, 138)
        flex.append(x[:, ix("elbow." + a)].copy())
        for finger in FINGERS:
            for suffix, num in zip(
                ("MCP", "PIP", "DIP"), [2, 5, 3] if finger == "index" else [24, 30, 16]
            ):
                x[:, ix(finger + suffix + "." + a)] = num if a == "R" else 0
    x[:, ix("shoulderFlex.R")] = np.clip(
        np.degrees(
            np.arctan2(
                target[:, 6, 1] - target[:, 5, 1], target[:, 5, 2] - target[:, 6, 2]
            )
        ),
        0,
        105,
    )
    x[:, ix("oppose.R")] = 18
    x[:, ix("thumbMCP.R")] = 9
    x[:, ix("thumbIP.R")] = 8
    for side, i in (("R", 12), ("L", 16)):
        v, w = np.diff(target[:, i : i + 3], axis=1).transpose(1, 0, 2)
        knee = np.degrees(
            np.arctan2(np.linalg.norm(np.cross(v, w), axis=1), (v * w).sum(1))
        )
        x[:, ix("knee." + side)] = np.clip(knee, 3, 129)
        x[:, ix("hipFlex." + side)] = np.clip(
            np.degrees(np.arctan2(v[:, 1], -v[:, 2])), -5, 76
        )
    x = project(mo, np.tile(list(mo.rest.values()), (n, 1)), x)
    start = x.copy()
    scale = np.ones(len(keys))
    scale[1:4] = 0.005

    def res(z):
        p, a = mo.evaluate(controls(z.reshape(-1, len(keys))))[:2]
        r = (a @ rig.A.transpose(0, 2, 1))[:, sel].reshape(n, -1, 20, 3, 3)
        p = p[:, sel].reshape(n, -1, 20, 3)
        diff = (p[:, :, pos] - target[:, None, pos]) * np.array(
            [1, 1, 1, 1.6, 2.4, 1, 1, 1, 1, 1, 2, 2, 1, 1, 2, 2]
        )[None, None, :, None]
        ang = (r[:, :, orient] - axes[:, None, orient]) * np.array(
            [0.06, 0.055, 0.12, 0.035, 0.03, 0.21, 0.03, 0.03, 0.05, 0.06, 0.06]
        )[None, None, :, None, None]
        return np.concatenate(
            [
                diff.reshape(*z.shape[:2], -1),
                ang.reshape(*z.shape[:2], -1),
                0.005
                * (
                    z[:, :, [ix("elbow.R"), ix("elbow.L")]] - np.stack(flex, 1)[:, None]
                ),
                0.00038 * (z - start[:, None, :]) / scale,
            ],
            2,
        )

    lo, hi = np.array([v[:2] for v in mo.rules.values()]).T
    for k in keys:
        if k.startswith("shrug"):
            lo[ix(k)] = -1
            hi[ix(k)] = 4
        if k.startswith("protract"):
            lo[ix(k)] = -9
            hi[ix(k)] = 9
        if k.startswith("armTurn"):
            lo[ix(k)] = -35
            hi[ix(k)] = 55
    # Batched finite differences with a bounded line search. Only evaluate
    # rows allowed by the same coupled limits as the HS01 movement studies.
    for side in ("L", "R"):
        lo[ix("elbow." + side)] = 9
        lo[ix("wristFlex." + side)], hi[ix("wristFlex." + side)] = -32, 32
    for iteration in range(18):
        h = 0.02
        trial = (
            x[:, None, :]
            + np.vstack([np.zeros(len(keys)), np.eye(len(keys))[cols]])[None, :, :]
            * h
            * scale
        )
        ok = mo.inspect(controls(trial.reshape(-1, len(keys))))[0].reshape(n, -1)
        trial[~ok] = np.broadcast_to(x[:, None, :], trial.shape)[~ok]
        r = res(trial)
        j = (r[:, 1:] - r[:, :1]) / h
        step = np.linalg.solve(
            j @ j.transpose(0, 2, 1)
            + np.eye(len(cols)) * (0.003 if iteration < 6 else 0.001) ** 2,
            -j @ r[:, :1].transpose(0, 2, 1),
        )[:, :, 0]
        step = np.clip(step, -15, 15) * scale[cols]
        steps = np.array([0, 1, 0.62, 0.35, 0.16, 0.08, 0.03])
        y = np.repeat(x[:, None, :], len(steps), axis=1)
        y[:, 1:, cols] = np.clip(
            x[:, None, cols] + steps[None, 1:, None] * step[:, None, :],
            lo[cols] + 0.05,
            hi[cols] - 0.05,
        )
        y = project(
            mo, np.repeat(x, len(steps), axis=0), y.reshape(-1, len(keys))
        ).reshape(y.shape)
        ok = mo.inspect(controls(y.reshape(-1, len(keys))))[0].reshape(n, -1)
        y[~ok] = np.broadcast_to(x[:, None, :], y.shape)[~ok]
        scores = np.linalg.norm(res(y), axis=2)
        x = y[np.arange(n), scores.argmin(1)]
    p, a = mo.evaluate(controls(x))[:2]
    return (x, p, a)


def project(mo, old, y):
    """Backtrack only coupled groups that fail inspection, always check the result."""
    keys = list(mo.rest)
    for i in range(4):
        ok, why, *_ = mo.inspect(dict(zip(keys, y.T)))
        if ok.all():
            return y
        for tag, mask in why.items():
            if tag.endswith((".L", ".R")):
                prefix = (
                    ("hip", "knee", "shin")
                    if tag.startswith(("hip", "knee"))
                    else ("dorsi", "invert", "toe", "knee")
                    if "ankle" in tag
                    else ("pronate", "wrist", "radial", "elbow")
                    if tag.startswith(("elbow", "wrist"))
                    else ("arm", "shoulder", "protract", "shrug")
                )
                cols = [
                    j
                    for j, k in enumerate(keys)
                    if k.startswith(prefix) and k.endswith(tag[-2:])
                ]
            elif "combined" in tag:
                cols = [j for j, k in enumerate(keys) if k.startswith(tag.split()[0])]
            else:
                cols = list(range(4, 19))
            idx = np.ix_(mask, cols)
            y[idx] = old[idx] + (0.5 if i < 3 else 0) * (y[idx] - old[idx])
    bad = ~mo.inspect(dict(zip(keys, y.T)))[0]
    y[bad] = old[bad]
    return y
