"""Joint tracking and swept clearance constraints for HS01. No length channels."""

import numpy as np
from smg_body import project
from smg_grip import socket


def refine(
    motion, x, target, grip, cloud, held, air, sole, width, left, preserve, offset
):
    """Solve in independent joint coordinates, with active ROM and sole constraints.
    target is (n,20,3) in source world coordinates. Offsets are wrist preferences.
    """
    g = motion.rig
    n = len(x)
    old = x.copy()
    cols = [
        3,
        19,
        20,
        21,
        22,
        23,
        24,
        25,
        26,
        27,
        32,
        33,
        34,
        35,
        37,
        38,
        56,
        57,
        58,
        59,
        60,
        61,
        62,
        63,
        64,
        69,
        70,
        71,
        72,
        74,
        75,
    ]
    scale = np.ones(93)
    scale[3] = 0.005
    lo, hi = np.asarray([v[:2] for v in motion.rules.values()]).T
    lo[[24, 61]] = 10
    lo[[26, 63]] = -32
    hi[[26, 63]] = 32
    bound = np.array(
        [
            9,
            14,
            16,
            10,
            3,
            5,
            17,
            7,
            6,
            5,
            22,
            8,
            10,
            22,
            13,
            8,
            16,
            17,
            14,
            4,
            6,
            23,
            8,
            9,
            6,
            22,
            8,
            10,
            22,
            13,
            8,
        ]
    )
    least = np.minimum(
        old[:, cols], np.maximum(old[:, cols] - bound * scale[cols], lo[cols] + 0.015)
    )
    most = np.maximum(
        old[:, cols], np.minimum(old[:, cols] + bound * scale[cols], hi[cols] - 0.015)
    )
    t, r = socket(grip)
    prop = cloud @ r.T + t

    def fk(rows):
        return motion.evaluate(dict(zip(motion.rest, rows.T)))[:2]

    p0, a0 = fk(old)
    goals = target[:, [6, 7, 10, 11, 13, 14, 15, 17, 18, 19]].copy()
    goals[:, [1, 3]] += offset
    wt = np.array([0.36, 1.0, 0.32, 0.79, 0.45, 1.7, 0.82, 0.45, 1.7, 0.82])

    def objective(rows):
        c = rows.reshape(n, -1, 93)
        p, a = fk(rows)
        p = p.reshape(n, -1, 76, 3)
        a = a.reshape(n, -1, 76, 3, 3)
        pred = p[:, :, [17, 20, 49, 52, 40, 42, 43, 72, 74, 75]]
        err = (pred - goals[:, None]) * wt[None, None, :, None]
        ang = (a[:, :, [20, 52, 42, 74]] - a0[:, None, [20, 52, 42, 74]]) * np.array(
            [0.139, 0.058, 0.058, 0.058]
        )[None, None, :, None, None]
        rot = a[:, :, 1] @ g.A[1].T
        arm = (p[:, :, 52] - p[:, :, 1])[:, :, None] @ rot
        hand = (p[:, :, 52] + 0.085 * a[:, :, 52, :, 1] - p[:, :, 1])[:, :, None] @ rot

        def side(pt):
            x, y, z = pt[:, :, 0].transpose(2, 0, 1)
            return np.maximum(
                0, np.minimum.reduce([left + x, 0.215 - abs(y), 0.17 - z, z + 0.43])
            )

        l = np.maximum(side(arm), side(hand))
        rel = (
            prop @ a[:, :, 20].swapaxes(-2, -1) + p[:, :, 20, None] - p[:, :, 1, None]
        ) @ rot
        i, j, k = rel.transpose(3, 0, 1, 2)
        d = np.maximum(
            0, np.minimum.reduce([width - i, 0.205 - abs(j), 0.153 - k, k + 0.51])
        ).max(2)
        loss = np.stack([l * 2.8, d * held[:, None] * 3.1], axis=-1)
        foot = []
        for bone, shape in zip([42, 74], sole):
            z = (shape @ (a[:, :, bone] @ g.A[bone].T)[:, :, 2, :, None]).min(2)[
                :, :, 0
            ] + p[:, :, bone, 2]
            foot.append(z)
        ground = (np.minimum(*foot) - air[:, None]) * 2.6
        reg = ((c[:, :, cols] - old[:, None, cols]) / scale[cols]) * 0.00156
        return np.concatenate(
            [z.reshape(n, c.shape[1], -1) for z in [err, ang, loss, ground, reg]],
            axis=-1,
        )

    eye = np.eye(93)[cols] * scale
    for it in range(7):
        h = 0.05
        trial = x[:, None] + np.vstack([np.zeros(93), eye])[None] * h
        flat = trial.reshape(-1, 93)
        ok = motion.inspect(dict(zip(motion.rest, flat.T)))[0].reshape(n, -1)
        trial[~ok] = np.broadcast_to(x[:, None, :], trial.shape)[~ok]
        residual = objective(flat)
        J = (residual[:, 1:] - residual[:, :1]) / h
        delta = np.linalg.solve(
            J @ J.swapaxes(1, 2) + np.eye(len(cols)) * 1.7e-6,
            -J @ residual[:, 0, :, None],
        )[:, :, 0]
        dx = np.clip(delta, -6, 6) * scale[cols]
        test = np.repeat(x[:, None, :], 4, axis=1)
        test[:, :, cols] = np.clip(
            x[:, None, cols]
            + np.array([0, 1, 0.55, 0.21])[None, :, None] * dx[:, None],
            least[:, None],
            most[:, None],
        )
        test = project(motion, np.repeat(x, 4, axis=0), test.reshape(-1, 93)).reshape(
            n, 4, 93
        )
        scores = np.linalg.norm(objective(test.reshape(-1, 93)), axis=2)
        x = test[np.arange(n), scores.argmin(1)]
    x[preserve] = old[preserve]
    return x


def stance(mo, x, goal, side, quality):
    """Resolve stance XY before swing height. No correction to root travel."""
    j = 42 + 32 * side
    col = np.arange(32, 36) + 37 * side
    lo, hi = np.asarray([v[:2] for v in mo.rules.values()]).T
    start = x.copy()
    lb = np.maximum(start[:, col] - [16, 9, 10, 14], lo[col] + 0.002)
    ub = np.minimum(start[:, col] + [16, 9, 10, 14], hi[col] - 0.002)
    n = len(x)

    def fk(rows):
        return mo.evaluate(dict(zip(mo.rest, rows.T)))[:2]

    p, a = fk(start)

    def res(rows):
        P, B = fk(rows)
        target = goal[:, None]
        err = P[:, j].reshape(n, -1, 3) - target
        knee = P[:, j - 2].reshape(n, -1, 3) - p[:, None, j - 2]
        foot = B[:, j].reshape(n, -1, 9) - a[:, None, j].reshape(n, 1, 9)
        reg = rows.reshape(n, -1, 93)[:, :, col] - start[:, None, col]
        return np.concatenate(
            (err * [quality, quality, 0.87], knee * 0.56, foot * 0.072, reg * 0.0018),
            axis=-1,
        )

    for i in range(7):
        y = x[:, None] + np.vstack([np.zeros(93), np.eye(93)[col]])[None] * 0.01
        flat = y.reshape(-1, 93)
        ok = mo.inspect(dict(zip(mo.rest, flat.T)))[0].reshape(n, -1)
        # Use the inward difference on active joint limits.
        sign = np.where(ok, 1.0, -1.0)
        y[~ok] = 2 * np.broadcast_to(x[:, None], y.shape)[~ok] - y[~ok]
        ok = mo.inspect(dict(zip(mo.rest, flat.T)))[0].reshape(n, -1)
        y[~ok] = np.broadcast_to(x[:, None], y.shape)[~ok]
        z = res(flat)
        J = (z[:, 1:] - z[:, :1]) * sign[:, 1:, None] * 100
        step = np.linalg.solve(
            J @ J.swapaxes(-1, -2) + np.eye(4) * 3.0e-6, -J @ z[:, 0, :, None]
        )[:, :, 0]
        trial = np.repeat(x[:, None], 4, axis=1)
        trial[:, 1:, col] = np.clip(
            x[:, None, col]
            + np.clip(step, -5, 5)[:, None] * np.array([1, 0.48, 0.18])[None, :, None],
            lb[:, None],
            ub[:, None],
        )
        flat = trial.reshape(-1, 93)
        ok = mo.inspect(dict(zip(mo.rest, flat.T)))[0].reshape(n, -1)
        trial[~ok] = np.broadcast_to(x[:, None, :], trial.shape)[~ok]
        x = trial[np.arange(n), np.linalg.norm(res(flat), axis=2).argmin(1)]
    return x
