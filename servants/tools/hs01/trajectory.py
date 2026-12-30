"""Compare a proposed trajectory to the delivered FK, independently of skin.
All samples use the original exercise clock, including the staged hinge studies.
"""

import numpy as np
from exercises import exercises, sample


def excursion(motion, study, goal=None, subdivisions=4):
    if not 1 <= study <= len(exercises()) or subdivisions < 2:
        raise ValueError("unknown exercise or missing subframes")
    end = 119 * subdivisions
    tick = np.arange(end + 1)
    if goal is None:
        goal = exercises()[study - 1][2]
    return sample(motion.rest, goal, np.minimum(tick, end - tick) / end)


def measured_bends(xyz):
    """Hinge angles from joint positions, independent of roll drivers."""
    xyz = np.asarray(xyz)
    result = {}
    for side, offset in [("R", 0), ("L", 32)]:
        for name, chain in [("elbow", [14, 17, 20]), ("knee", [37, 40, 42])]:
            a, b, c = np.moveaxis(xyz[..., np.array(chain) + offset, :], -2, 0)
            u = b - a
            v = c - b
            result[name + "." + side] = np.degrees(
                np.arctan2(np.linalg.norm(np.cross(u, v), axis=-1), (u * v).sum(-1))
            )
    return result


def path_metrics(target, actual, subdivisions=4):
    """Compare paths at the same time, without time warping or recentering."""
    if target.shape != actual.shape or target.shape != (119 * subdivisions + 1, 76, 3):
        raise ValueError("unmatched study")
    for side, offset in [("R", 0), ("L", 32)]:
        for name, index in [
            ("elbow", 17),
            ("wrist", 20),
            ("palm", 21),
            ("knee", 40),
            ("ankle", 42),
            ("toe", 43),
        ]:
            j = index + offset
            a = target[:, j] * 1000
            b = actual[:, j] * 1000
            dist = lambda x: np.linalg.norm(x, axis=-1)
            length = lambda x: dist(np.diff(x, axis=0)).sum()
            d = dist(a - b)
            visible = b[::subdivisions]
            yield dict(
                point=name + "." + side,
                reference_mm=length(a),
                actual_mm=length(b),
                rms_mm=np.sqrt(np.mean(d**2)),
                max_mm=d.max(),
                peak_pose_mm=d[len(d) // 2],
                max_frame_step_mm=dist(np.diff(visible, axis=0)).max(),
                max_second_difference_mm=dist(np.diff(visible, n=2, axis=0)).max(),
            )
