"""One private sidearm in the registered right grip frame."""

from functools import lru_cache
from pathlib import Path
import hashlib
import io
import os

import numpy as np


SHA256 = "32a8651f3daa8e0dea4a680b031ee01deca437915b67799f86dcad9887776457"
FAMILIES = ("pistol", "pistol223", "plasmaPistol")
PREFIXES = tuple(name + "/" for name in FAMILIES)


def selected():
    path = Path.home() / "artifacts/Fallout-Game/W04.E6E6bwZC/candidate/pistol.npz"
    return Path(os.environ.get("PISTOL_MODEL", path)).expanduser().resolve()


@lru_cache(maxsize=2)
def mesh(file):
    data = Path(file).read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError("PISTOL_MODEL must reference the registered private sidearm")
    with np.load(io.BytesIO(data), allow_pickle=False) as src:
        v, f, c = (np.ascontiguousarray(src[k]) for k in "vtc")
    if v.dtype != np.float32 or f.dtype != np.int32 or c.dtype != np.uint8:
        raise ValueError("Unexpected sidearm format")
    if v.shape != (len(v), 3) or f.shape != (len(f), 3) or c.shape != (len(f), 4):
        raise ValueError("Invalid sidearm streams")
    if not np.isfinite(v).all() or f.min() < 0 or f.max() >= len(v):
        raise ValueError("Invalid sidearm surface")
    for a in (v, f, c):
        a.flags.writeable = False
    return v, f, c


@lru_cache(maxsize=2)
def emitter(file):
    # The model includes its mounting pitch. Find the foremost circular
    # cap along the bore, not the highest vertex in the grip frame.
    pitch = np.radians(3.)
    axis = np.array([0., np.cos(pitch), np.sin(pitch)])
    v = mesh(file)[0].astype(float)
    depth = v @ axis
    rim = v[depth >= depth.max() - 1e-6]
    if len(rim) != 24 or np.ptp(rim[:, (0, 2)], axis=0).min() <= 0:
        raise ValueError("Missing sidearm emitter")
    center = rim.mean(axis=0)
    center.flags.writeable = axis.flags.writeable = False
    return center, axis


def presentation(key, row):
    """Replace just the visual muzzle landmark. Keep the stored control immutable."""
    if not key.startswith(PREFIXES) or row.get("prop") is None or "muzzle" not in row.get("points", {}):
        return row
    transform = np.asarray(row["prop"])
    point = transform[:3] + transform[3:].reshape(3, 3) @ emitter(selected())[0]
    return {**row, "points": {**row["points"], "muzzle": point.tolist()}}
