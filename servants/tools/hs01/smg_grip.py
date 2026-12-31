"""Grip-space contact on an immutable exterior. Units in the contact grid are mm."""

import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial.transform import Rotation

from motion import FINGERS

LOW = np.array([-64, -124, -128])


def volume(v, f, step=1.25):
    import igl

    x, y, z = [np.arange(lo, hi, step) for lo, hi in zip(LOW, [82, 120, 92])]
    # Sample absolute generalized winding to handle overlapping closed pieces.
    inside = np.zeros((len(x), len(y), len(z)), bool)
    for off in range(0, len(x), 4):
        q = np.stack(np.meshgrid(x[off : off + 4], y, z, indexing="ij"), axis=-1)
        r = igl.fast_winding_number(v.astype(float), f, q.reshape(-1, 3) / 1000)
        inside[off : off + 4] = (abs(r) > 0.5).reshape(q.shape[:-1])
    return step * (distance_transform_edt(~inside) - distance_transform_edt(inside))


def sdf(grid, v, step=1.25):
    coords = (v - LOW) / step
    return map_coordinates(
        grid, coords.reshape(-1, 3).T, order=1, mode="nearest"
    ).reshape(v.shape[:-1])


def digit_columns(mo, side="R"):
    return [
        list(mo.rest).index(k + "." + side)
        for k in ["cup", "oppose", "thumbMCP", "thumbIP"]
        + [f + j for f in FINGERS for j in ("MCP", "PIP", "DIP", "Spread")]
    ]


def socket(v):
    return v[:3] * 0.001, Rotation.from_rotvec(v[3:6], degrees=True).as_matrix()


def grasp(mo, skin, shells, rings, tri, grid, initial=None, relaxed=False):
    """Fit a single reusable hand frame. Optimise all pads together with palm and web."""
    cols = digit_columns(mo)
    bounds = np.array([v[:2] for v in mo.rules.values()])[cols]
    base = np.array(list(mo.rest.values()), float)
    # Position in mm, rotations and finger channels in degrees.
    init = (
        np.array(
            [
                -39,
                91,
                12,
                0,
                0,
                0,
                1,
                39,
                14,
                18,
                -9,
                5,
                6,
                0,
                -9,
                12,
                14,
                0,
                -8,
                15,
                16,
                0,
                -8,
                16,
                19,
                0,
            ],
            float,
        )
        if initial is None
        else initial.copy()
    )
    lo = np.r_[[-64, 38, 4, -12, -12, -15], bounds[:, 0] + 0.1]
    hi = np.r_[[-18, 106, 48, 12, 12, 15], bounds[:, 1] - 0.1]
    init = np.clip(init, lo, hi)
    # Include face interiors so a gap between surface samples cannot hide a large cut.
    groups = [
        np.flatnonzero((shells == j) & (rings >= k))
        for j, k in enumerate([0, 2, 3, 4, 4, 4, 4])
        if j
    ]

    def evaluate(y):
        x = np.tile(base, (len(y), 1))
        x[:, cols] = y[:, 6:]
        x[:, list(mo.rest).index("wristFlex.R")] = 32
        return dict(zip(mo.rest, x.T))

    def valid(y):
        return mo.inspect(evaluate(y))[0]

    def res(y, fast=False):
        p, a = mo.evaluate(evaluate(y))[:2]
        pts = np.stack(
            [(skin.deform(u, b) - u[20]) @ b[20] * 1000 for u, b in zip(p, a)]
        )
        q = (pts - y[:, None, :3]) @ Rotation.from_rotvec(
            y[:, 3:6], degrees=True
        ).as_matrix()
        d = sdf(grid, q if fast else np.concatenate([q, q[:, tri].mean(2)], axis=1))
        gaps = np.stack([d[:, idx].min(1) for idx in groups], axis=1)
        # Penalise web interference and constrain neighbouring finger centre lines.
        mid = np.stack(
            [
                q[:, 96 + 72 * i : 168 + 72 * i].reshape(len(y), 8, 9, 3).mean(2)
                for i in range(4)
            ],
            axis=1,
        )
        near = np.linalg.norm(mid[:, 1:, :, None] - mid[:, :-1, None, :], axis=-1)
        return np.concatenate(
            [
                np.minimum(d - (1.2 if relaxed else 1.35), 0) * (1.4 if fast else 3.5),
                (gaps - 1.0) * [2, 1, 2, 2, 2, 2],
                np.minimum(near.min((2, 3)) - (19 if relaxed else 21.3), 0) * 2,
                np.minimum(0, y[:, [15, 16, 19, 20, 23, 24]] - [30, 19, 36, 20, 40, 22])
                * (0 if relaxed else 0.24),
                (y - init)
                * np.r_[
                    [0.045] * 3,
                    [0.14 if relaxed else 0.32] * 3,
                    [0.018 if relaxed else 0.04] * 20,
                ],
            ],
            axis=1,
        )

    rng = np.random.default_rng(117)
    y = init[None]
    sigma = np.array([8, 14, 12, 5, 6, 7, 2, 4, 8, 9] + [12, 19, 10, 2] * 4)
    elite = y
    for i in range(58):
        pool = elite[rng.integers(len(elite), size=80)] + rng.normal(
            size=(80, len(init))
        ) * sigma * max(0.075, 0.91 ** (i / 2))
        pool = np.clip(pool, lo, hi)
        for j in (10, 14, 18, 22):
            pool[:, j + 2] = np.clip(
                pool[:, j + 2],
                0.4 * pool[:, j + 1] - 10,
                0.76 * np.maximum(pool[:, j + 1], 0) + 9,
            )
        pool = np.vstack([elite, pool[valid(pool)]])
        cost = np.linalg.norm(res(pool, True), axis=1)
        elite = pool[np.argsort(cost)[:8]]
    y = elite[:1]
    assert valid(y).all()
    for it in range(32):
        step = 0.18 if it < 20 else 0.08
        trial = np.clip(y + np.eye(len(init)) * step, lo, hi)
        bad = ~valid(trial)
        trial[bad] = np.clip(2 * y - trial[bad], lo, hi)
        trial[~valid(trial)] = y
        r = res(np.vstack([y, trial]))
        j = (r[1:] - r[:1]) / np.where(
            abs(np.diag(trial - y)) < 1e-6, 1, np.diag(trial - y)
        )[:, None]
        dx = np.linalg.solve(
            j @ j.T + np.eye(len(init)) * (0.32 if it < 20 else 0.04), -j @ r[0]
        )
        opts = np.clip(
            y
            + np.array([0, 1, 0.6, 0.25, 0.12, 0.05, 0.02])[:, None]
            * np.clip(dx, -6, 6),
            lo,
            hi,
        )
        opts = opts[valid(opts)]
        y = opts[np.argmin(np.linalg.norm(res(opts), axis=1))][None]
    return y[0]
