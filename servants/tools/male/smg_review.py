"""Opt-in review prop. The private exterior stays outside the source tree."""

import os
from functools import lru_cache
from pathlib import Path
import numpy as np


def selected():
    return os.environ.get("SMG_REVIEW_MESH")


@lru_cache(maxsize=2)
def assets(file):
    with np.load(Path(file), allow_pickle=False) as src:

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
