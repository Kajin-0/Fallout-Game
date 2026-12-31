"""Opt-in, offline review of a private single-barrel heavy implement.

Local metres, right/forward/up, fixed grip origin. A take keeps its original
matrices, exposure clock, visibility and hand controls. Never install a model
or change the fallback registry. Both light passes must use the new socket.
"""

import hashlib
from io import BytesIO
from pathlib import Path

import numpy as np


class ReviewHeavy:
    def __init__(self, path, expected_sha256):
        raw = Path(path).read_bytes()
        if hashlib.sha256(raw).hexdigest() != expected_sha256:
            raise ValueError("Unexpected review mesh")
        with np.load(BytesIO(raw), allow_pickle=False) as data:
            self.v, self.t, self.c, self.tip = (
                data[k] for k in ("v", "t", "c", "muzzle")
            )
        if (
            self.v.ndim != 2
            or self.v.shape[1] != 3
            or not len(self.v)
            or self.v.dtype.kind != "f"
            or not np.isfinite(self.v).all()
            or self.t.ndim != 2
            or self.t.shape[1] != 3
            or not len(self.t)
            or self.t.dtype != np.int32
            or self.t.min() < 0
            or self.t.max() >= len(self.v)
            or self.c.shape != (len(self.t), 4)
            or self.c.dtype != np.uint8
            or self.tip.shape != (3,)
            or not np.isfinite(self.tip).all()
        ):
            raise ValueError("Malformed review geometry")
        rim = self.v[np.abs(self.v[:, 1] - self.v[:, 1].max()) < 1e-6]
        if len(rim) < 3 or not np.allclose(
            (rim.min(0) + rim.max(0)) / 2, self.tip, atol=1e-5
        ):
            raise ValueError("Socket is off the front rim")

    def __call__(self, rig):
        family, origin, frame = rig.prop
        if family != "heavy":
            raise ValueError("Expected the heavy class")
        return self.v @ frame.T + origin, self.t, self.c

    def prepare(self, key, take):
        if not key.startswith("heavy/"):
            raise ValueError("Unexpected family")
        result = []
        for pose, row in take:
            if row["prop"] is not None:
                transform = np.asarray(row["prop"], dtype=float)
                frame = transform[3:].reshape(3, 3)
                if (
                    not np.allclose(frame.T @ frame, np.eye(3), atol=1e-5)
                    or np.linalg.det(frame) < 0
                ):
                    raise ValueError("Expected a rigid attachment")
                muzzle = transform[:3] + frame @ self.tip
                row = dict(row, points=dict(row["points"], muzzle=muzzle.tolist()))
            result.append((pose, row))
        return result

    def plates(self, baker, action, take):
        """Use a dedicated PlayerBaker. Return unpacked views and effects."""
        from action_bake import bake

        import fire_stream
        from emission import render_light

        key = "heavy/" + action
        frames = self.prepare(key, take)
        baker.implements = {"heavy": self}
        result, atlas = bake(baker.r, baker, key, frames, prepared=True)
        render_light(baker, key, frames, result, atlas)
        if action == "Flame":
            fire_stream.render(baker, key, frames, result, atlas)
        return result, atlas
