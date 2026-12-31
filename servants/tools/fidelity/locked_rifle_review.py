"""A single immutable local mesh for opt-in offline rifle-class reviews."""

from hashlib import sha256
from io import BytesIO
from pathlib import Path

import numpy as np


def rigid(origin, axes):
    center, frame = np.asarray(origin, float), np.asarray(axes, float)
    if (
        center.shape != (3,)
        or frame.shape != (3, 3)
        or not np.isfinite(center).all()
        or not np.allclose(frame.T @ frame, np.eye(3), atol=1.0e-6, rtol=0)
        or np.linalg.det(frame) <= 0
    ):
        raise ValueError("Only finite, right-handed rigid placement is supported")
    return center, frame


class LockedRifle:
    def __init__(self, path, expected):
        data = Path(path).read_bytes()
        self.digest = sha256(data).hexdigest()
        if self.digest != expected:
            raise ValueError("Rifle checksum changed")
        with np.load(BytesIO(data), allow_pickle=False) as z:
            for field in ("v", "t", "c", "grip", "muzzle", "support"):
                a = z[field]
                if not np.isfinite(a).all():
                    raise ValueError(field)
                setattr(
                    self, field, np.frombuffer(a.tobytes(), a.dtype).reshape(a.shape)
                )
        if (
            self.v.ndim != 2
            or self.v.shape[1] != 3
            or self.v.dtype != np.float32
            or self.t.ndim != 2
            or self.t.shape[1] != 3
            or len(self.t) == 0
            or self.t.dtype != np.int32
            or self.t.min() < 0
            or self.t.max() >= len(self.v)
            or self.c.shape != (len(self.t), 4)
            or self.c.dtype != np.uint8
            or any(x.shape != (3,) for x in [self.grip, self.support, self.muzzle])
        ):
            raise ValueError("Invalid held surface")

    def __call__(self, rig):
        family, o, g = rig.prop
        if family != "huntingRifle":
            raise ValueError("Expected the generic rifle family")
        o, g = rigid(o, g)
        if not np.allclose(
            rig.notes["muzzle"], o + g @ self.muzzle, atol=1.0e-6, rtol=0
        ):
            raise ValueError("Stale muzzle")
        return self.v @ g.T + o, self.t, self.c

    def placed(self, row, origin, axes):
        o, g = rigid(origin, axes)
        if row.get("prop") is None:
            raise ValueError("Missing held prop")
        pts = dict(row["points"])
        for name in ("grip", "muzzle", "support"):
            pts[name] = (o + g @ getattr(self, name)).tolist()
        return dict(row, prop=[*o, *g.ravel()], points=pts)
