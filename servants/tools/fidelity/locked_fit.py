"""Shared geometry-free review helpers. All points are in metres.

Use grip-space hand controls from a private review. Inactive hands may be
released. The only adjusted quantity here is rigid placement. The caller
still has to re-pose the arms and audit the deformed sleeve and hand mesh.
"""

import numpy as np

from heavy_grasp import arm


def reachable_origin(origin, axes, shoulders, anchors, limits, passes=7):
    """Project rigid placement into each engaged arm's reach shell."""
    pairs = list(zip(shoulders, anchors, limits, strict=True))
    out = np.array(origin, dtype=float, copy=True)
    for _ in range(passes):
        changed = False
        for pivot, contact, (minimum, maximum) in pairs:
            if contact is None:
                continue
            delta = out + axes @ contact - pivot
            length = np.linalg.norm(delta)
            if not 0 <= minimum <= maximum or length < 1e-9:
                raise ValueError("Invalid reach constraint")
            reach = np.clip(length, minimum, maximum)
            if length != reach:
                out += (delta / length) * (reach - length)
                changed = True
        if not changed:
            break
    return out


def pivot_at(origin, axes, anchor, turn, shift):
    """Rotate about an existing hand anchor and apply a rigid local shift."""
    for frame in (axes, turn):
        if not np.allclose(frame.T @ frame, np.eye(3), atol=1e-6, rtol=0) or (
            np.linalg.det(frame) < 0
        ):
            raise ValueError("A proper rotation is required")
    new_axes = axes @ turn
    return origin + (axes - new_axes) @ anchor + new_axes @ shift, new_axes


def close_chain(matrices, targets, poles, orientations):
    """Keep input poses intact if either arm cannot reach the locked hold."""
    trial = matrices.copy()
    for joint, wrist, pole, basis in zip(
        (5, 9), targets, poles, orientations, strict=True
    ):
        if wrist is not None:
            arm(trial, joint, wrist, pole, basis)
    return trial
