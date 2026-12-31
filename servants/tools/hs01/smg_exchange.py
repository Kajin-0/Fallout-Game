"""Wrist-relative load path and receiver-local guide for the two removable instances."""

import numpy as np

from smg_body import project
from smg_grip import socket
from smg_track import interpolate, pose


def seat(base, center, distance=0.0):
    u, B = base
    return pose(u + B @ (center + np.array([0.0, 0.225, -1.0]) * distance), B)


def guide(base, center, end, f):
    """Pull axially before any rotation. Evaluate insertion in reverse."""
    if f <= 0.55:
        return seat(base, center, 0.083 * f / 0.55)
    return interpolate(seat(base, center, 0.083), end, (f - 0.55) / 0.45)


def align(mo, start, socket_data, left_cloud, advance, depth, forearm=0.0):
    """Refit the arm from the hand surface using the original lateral grip.
    No scale or finger length channels. Keep a positive flex reserve.
    """
    x = start.copy()
    cols = list(range(19, 28)) + list(range(56, 65))
    lo, hi = np.asarray([v[:2] for v in mo.rules.values()]).T
    lo[[24, 61]] = 11
    lo[[26, 63]] = -32
    hi[[26, 63]] = 32
    delta = np.array([25, 11, 19, 5, 8, 23, 11, 9, 9, 27, 25, 29, 7, 9, 38, 16, 16, 12])
    n = len(start)
    lower = np.minimum(x[:, cols], np.maximum(x[:, cols] - delta, lo[cols] + 0.10))
    upper = np.maximum(x[:, cols], np.minimum(x[:, cols] + delta, hi[cols] - 0.10))
    t, r = socket(socket_data)

    def fk(X):
        return mo.evaluate(dict(zip(mo.rest, X.T)))[:2]

    p0, b0 = fk(start)
    target = p0[:, 20].copy()
    target[:, 1] += advance

    def residual(rows):
        p, a = fk(rows)
        p = p.reshape(n, -1, 76, 3)
        a = a.reshape(n, -1, 76, 3, 3)
        gun = p[:, :, 20] + a[:, :, 20] @ t
        B = a[:, :, 20] @ r
        wrist = ((p[:, :, 52] - gun)[:, :, None] @ B)[:, :, 0]
        hand = (
            wrist[:, :, None] + left_cloud[:, None] @ a[:, :, 52].swapaxes(-1, -2) @ B
        )
        gap = (
            hand[:, :, :, 0]
            - 0.70 * np.maximum(0, abs(hand[:, :, :, 1] - 0.224) - 0.043)
        ).max(2)
        plane = (gap + 0.021) * 1.65
        rail = (wrist[:, :, 1] - 0.226 - 0.225 * depth[:, None]) * 0.43
        lip = (wrist[:, :, 2] + 0.122 + depth[:, None] * 0.77) * 0.57
        supported = (p[:, :, 20] - target[:, None]) * 1.38
        arm = (p[:, :, 49] - p0[:, None, 49]) * 0.22
        arm[:, :, 0] += forearm
        rot = (a[:, :, [20, 52]] - b0[:, None, [20, 52]]) * np.array([0.104, 0.050])[
            None, None, :, None, None
        ]
        reg = (rows.reshape(n, -1, 93)[:, :, cols] - start[:, None, cols]) * 0.0012
        return np.concatenate(
            [
                z.reshape(n, p.shape[1], -1)
                for z in [plane, rail, lip, supported, arm, rot, reg]
            ],
            axis=2,
        )

    for j in range(12):
        trial = x[:, None] + np.vstack([np.zeros(93), np.eye(93)[cols]])[None] * 0.04
        flat = trial.reshape(-1, 93)
        ok = mo.inspect(dict(zip(mo.rest, flat.T)))[0].reshape(n, -1)
        trial[~ok] = np.broadcast_to(x[:, None, :], trial.shape)[~ok]
        z = residual(flat)
        J = (z[:, 1:] - z[:, :1]) / 0.04
        d = np.linalg.solve(
            J @ J.swapaxes(1, 2) + np.eye(len(cols)) * 1.0e-6, -J @ z[:, 0, :, None]
        )[:, :, 0]
        test = np.repeat(x[:, None, :], 4, axis=1)
        test[:, :, cols] = np.clip(
            x[:, None, cols]
            + np.array([0, 1, 0.53, 0.17])[None, :, None] * np.clip(d, -6, 6)[:, None],
            lower[:, None],
            upper[:, None],
        )
        test = project(mo, np.repeat(x, 4, axis=0), test.reshape(-1, 93)).reshape(
            n, 4, 93
        )
        x = test[
            np.arange(n),
            np.linalg.norm(residual(test.reshape(-1, 93)), axis=2).argmin(1),
        ]
    return x


def clearance_weight(t):
    """Workwear free part on Inspect 3 -> 4. No orientation or scale change.

    Interpolate between local lateral and clearance offsets, with a deeper
    pass beyond the sampled anchor. Stop the additional lift at both ends.
    The caller supplies the private offsets and validates both surfaces.
    """
    from scipy.interpolate import CubicHermiteSpline

    if not 0.5 <= t <= 0.75:
        raise ValueError("Outside free-part clearance interval")
    return float(
        CubicHermiteSpline(
            [0.5, 0.625, 0.685, 0.706, 0.75],
            [0, 1, 43 / 28, 36 / 28, 0],
            [0, 9.2, 0, -32, 0],
        )(t)
    )
