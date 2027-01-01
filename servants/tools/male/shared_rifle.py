"""Content-locked shared rifle and support equipment in local metres."""
from functools import lru_cache
from hashlib import sha256
from io import BytesIO
import os
from pathlib import Path

import numpy as np


MODELS = {
    "huntingRifle": ("RIFLE_MODEL", "W01-R04.ryYTJW1j/candidate/r04.npz",
                     "be79b22282fee4314b594c799efd7d417925bbf0bf42a29640dcd8f0e958e9cb"),
    "heavy": ("HEAVY_MODEL", "W05-R02.C5OQulax/candidate/heavy.npz",
              "d022c2c4cb04ade281819f9e25caf7a8d89920c130c0f3633ba25c4e77a7ba1d"),
}


def selected(family):
    env, path, _ = MODELS[family]
    return Path(os.environ.get(env, Path.home() / "artifacts/Fallout-Game" / path)).expanduser().resolve()


@lru_cache(maxsize=2)
def load(family, path):
    data = path.read_bytes()
    if sha256(data).hexdigest() != MODELS[family][2]:
        raise ValueError("Wrong equipment revision for " + family)
    with np.load(BytesIO(data), allow_pickle=False) as z:
        result = {}
        for k in z.files:
            v = z[k]
            result[k] = np.frombuffer(v.tobytes(), v.dtype).reshape(v.shape)
    return result


def mesh(family):
    bank = load(family, selected(family))
    return bank["v"], bank["t"], bank["c"]


def shared_rifle():
    return mesh("huntingRifle")


def place(q, family):
    kind, o, axes = q.prop
    if kind != family or not np.isfinite(o).all() or not np.allclose(
        axes.T @ axes, np.eye(3), rtol=0, atol=1e-5
    ) or np.linalg.det(axes) < .99998:
        raise ValueError("Expected rigid placement of " + family)
    v, f, c = mesh(family)
    return v @ axes.T + o, f, c
