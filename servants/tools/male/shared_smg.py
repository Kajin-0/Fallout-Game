"""Shared held SMG and detachable magazine. The private exterior stays outside the source tree."""

import os
import hashlib
import io
from functools import lru_cache
from pathlib import Path
import numpy as np


SHA256 = "819f707cefca6118694393e3567d03ae87cc81f3b4d9e557625ad46ef26bfb3c"
GRASP_OFFSET = (.002, .018, -.004)


def selected():
    default = Path.home() / "artifacts/Fallout-Game/W03-R02/candidate/sprite.npz"
    return Path(os.environ.get("SMG_MODEL", default)).expanduser().resolve()


@lru_cache(maxsize=2)
def assets(file):
    data = Path(file).read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError("SMG_MODEL must point to the approved private held SMG")
    with np.load(io.BytesIO(data), allow_pickle=False) as src:

        def part(tag):
            v, f, c = (np.ascontiguousarray(src[tag + k]) for k in "vtc")
            if v.dtype != np.float32 or f.dtype != np.int32 or c.dtype != np.uint8:
                raise ValueError("Unexpected prop format")
            if v.shape != (len(v), 3) or f.shape != (len(f), 3) or c.shape != (len(f), 4):
                raise ValueError("Invalid stream dimensions")
            if not np.isfinite(v).all() or f.min() < 0 or f.max() >= len(v):
                raise ValueError("Invalid surface")
            return v, f, c

        base, mag = part("0"), part("1")
    v, f, c = base
    m, t, h = mag
    full = (np.vstack((v, m)), np.vstack((f, t + len(v))), np.vstack((c, h)))
    for group in (base, mag, full):
        for buf in group:
            buf.flags.writeable = False
    return full, (base, mag)


def land_inspection(take):
    """Reseat just the tossed shell on the inherited landing plane.

    Preserve the two handoffs, separation, spin, horizontal trajectory and
    timing. The linear height correction changes only the initial vertical
    velocity. The still-held fresh component does not participate.
    """
    from components import CENTER, parts, read_pose
    from copy import deepcopy

    start, end = 5, 11
    samples = [(matrix, deepcopy(row)) for matrix, row in take]
    if len(samples) != 16 or "fresh" not in samples[end][1]:
        raise ValueError("Review inspection keys before changing the flight")
    dt = np.array([samples[i][1]["ms"] for i in range(start, end)])
    if np.any(dt <= 0):
        raise ValueError("Invalid hold duration")
    elapsed = dt.cumsum()
    p, m = read_pose(samples[end][1]["magazine"])
    local = parts()[1][0] - CENTER
    lift = float((local @ m[2] + p[2]).min())
    for index, time in enumerate(elapsed, start + 1):
        row = samples[index][1]
        row["magazine"][2] -= lift * float(time / elapsed[-1])
        row["points"]["ejected"] = row["magazine"][:3]
        x, r = read_pose(row["magazine"])
        floor = (local @ r[2] + x[2]).min()
        if floor < -1.0e-5 or (index == end and abs(floor) > 1.0e-5):
            raise ValueError("Magazine flight would intersect ground")
    return samples


@lru_cache(maxsize=2)
def emission(file):
    """Read the circular front rim of the selected exterior in grip space."""
    v = assets(file)[1][0][0]
    lip = v[v[:, 1] >= v[:, 1].max() - 1e-6].astype(float)
    if len(lip) < 8 or np.ptp(lip[:, (0, 2)], axis=0).min() <= 0:
        raise ValueError("Missing muzzle rim")
    origin = lip.mean(axis=0)
    origin.flags.writeable = False
    return origin


def presentation(key, row):
    """Retain the pose and cue. Place only the visual marker on the emitter rim."""
    if not key.startswith("smg10/") or row.get("prop") is None:
        return row
    if "muzzle" not in row.get("points", {}):
        return row
    transform = np.asarray(row["prop"])
    lip = transform[:3] + transform[3:].reshape(3, 3) @ emission(selected())
    return {**row, "points": {**row["points"], "muzzle": lip.tolist()}}


def fit_arm(matrices, shoulder, elbow, wrist, offset):
    """Reach a fixed visual socket, preserving both lengths and the elbow pole."""
    from scipy.spatial.transform import Rotation
    out = matrices.astype(float, copy=True)
    a, b, c = out[[shoulder, elbow, wrist], :3, 3]
    upper, lower = np.linalg.norm(b-a), np.linalg.norm(c-b)
    ray = c + offset - a
    length = np.linalg.norm(ray)
    axis = ray / length
    pole = b-a - axis * np.dot(b-a, axis)
    if np.linalg.norm(pole) < 1e-8:
        return out
    span = np.clip(length, abs(upper-lower)+1e-7, upper+lower-1e-7)
    along = (upper**2 - lower**2 + span**2) / (2*span)
    bend = np.sqrt(max(0, upper**2 - along**2))
    joint = a + along*axis + bend*pole/np.linalg.norm(pole)
    goal = a + span*axis
    for i, old, new in ((shoulder, b-a, joint-a), (elbow, c-b, goal-joint)):
        cross = np.cross(old, new)
        turn = Rotation.from_quat([*cross, np.linalg.norm(old)*np.linalg.norm(new)+old@new])
        out[i, :3, :3] = turn.as_matrix() @ out[i, :3, :3]
    out[elbow, :3, 3], out[wrist, :3, 3] = joint, goal
    return out


def fit_grasp(matrices, row):
    """Move only the gripping arm. Leave the prop and all timing channels intact."""
    if row.get('prop') is None or not row['hands'][0].startswith('trigger'):
        return matrices
    axes = np.asarray(row['prop'][3:]).reshape(3, 3)
    return fit_arm(matrices, 5, 6, 7, axes @ GRASP_OFFSET)


def resident_grasp(matrices, pivots, hand, axes):
    """The city palm is part of the right forearm, with no separate wrist bone."""
    out = matrices.copy()
    upper, fore = 11, 12
    points = [out[i, :3, :3] @ pivots[i] + out[i, :3, 3] for i in (upper, fore)]
    arm = np.repeat(np.eye(4)[None], 3, axis=0)
    arm[:2, :3, :3] = out[[upper, fore], :3, :3]
    arm[:, :3, 3] = [*points, hand]
    moved = fit_arm(arm, 0, 1, 2, axes @ GRASP_OFFSET)
    for i, bone in enumerate((upper, fore)):
        out[bone, :3, :3] = moved[i, :3, :3]
        out[bone, :3, 3] = moved[i, :3, 3] - moved[i, :3, :3] @ pivots[bone]
    return out
