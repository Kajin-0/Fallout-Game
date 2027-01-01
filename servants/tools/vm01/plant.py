"""Periodic draw anchors from measured soles and original travel.

Keep signed frame offsets, tile events and stride distance. Distribute
the discrepancy between sprite and posed stride on swings and flight.
"""
import numpy as np


def footpath(soles, projection, offsets, scale):
    # Scale maps the registered metre into native screen pixels on each axis.
    native = np.asarray(offsets, dtype=float)
    n = 2 * len(native)
    increments = np.repeat(np.roll(native, -1, axis=0) / 2, 2, axis=0)
    weights = np.ones(n)
    target = increments.copy()
    for side in soles:
        frames = np.asarray(side[:n], dtype=float)
        for i, current in enumerate(frames):
            following = frames[(i+1) % n]
            a, b = current[:, 2].min(), following[:, 2].min()
            if max(a,b) > .004:
                continue
            shared = (current[:, 2] < a + .012) & (following[:, 2] < b + .012)
            if shared.sum() < 3:
                continue
            patch = (current[shared] - following[shared]) @ projection.T
            target[i] = np.median(patch, axis=0) * scale
            weights[i] = 40
    # Solve cyclic first differences. No unconstrained shift of the track.
    eye = np.eye(n)
    diff = np.roll(eye, -1, axis=0) - eye
    weight = np.diag(weights)
    lhs = diff.T @ weight @ diff + .12 * eye
    rhs = diff.T @ weight @ (target-increments)
    correction = np.linalg.solve(lhs, rhs)
    correction[1::2] += increments[::2]
    if not np.all(np.isfinite(correction)):
        raise ArithmeticError('invalid foot anchor')
    return correction.round(6).tolist()
