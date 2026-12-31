"""Review skin with pose-space displacements in transported material frames."""

from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from skin76 import smooth, norm
from sleeve_field import Field


class RestField(Field):
    """Concentrate shaft influences. Keep the measured joint axes and rest offsets."""

    def __init__(self, *args, sharp=0.25, compliance=0.72):
        super().__init__(*args)
        self.compliance = compliance
        self.triangles = args[2]
        r = self.bone.v
        w = self.bone.w.toarray()
        # Repartition only garment samples near moving limb shafts.
        x, y, z = r.T
        sleeve = (
            smooth((abs(x) - 0.178) / 0.080)
            * smooth((1.52 - z) / 0.175)
            * smooth((z - 0.92) / 0.16)
        )
        leg = (
            smooth((abs(x) - 0.015) / 0.11)
            * smooth((1.01 - z) / 0.12)
            * smooth((z - 0.28) / 0.15)
        )
        power = 1 + sharp * np.maximum(sleeve, leg * 0.40)
        w = w ** power[:, None]
        w /= w.sum(1)[:, None]
        from scipy.sparse import csr_matrix

        self.bone.w = self.w = csr_matrix(w)

    def hinge(self, *args):
        # Shape samples supply the hinge contours.
        pass


def angle(x):
    return np.degrees(np.arccos(np.clip(x, -1, 1)))


def rotation(rig, world, i):
    return world[i] @ rig.A[i].T


def drivers(rig, a, j):
    """Read only transported segment rotations. Return reference frame and two channels."""
    if j in (14, 46, 37, 69):
        frame = rotation(rig, a, 7 if j in (14, 46) else 1)
        x, y, z = frame.T @ a[j, :, 1]
        # Swing on the sphere from the anatomical down axis.
        arc = angle(-z) / max(np.hypot(x, y), 1e-9)
        return frame, arc * y, arc * abs(x)
    if j == 11:
        frame = rotation(rig, a, 7)
        turn = Rotation.from_matrix(frame.T @ rotation(rig, a, j)).as_rotvec()
        return frame, np.degrees(turn[2]), 0
    return rotation(rig, a, j - 1), angle(a[j - 3, :, 1] @ a[j, :, 1]), 0


# Each curve is a strip in joint space. Adjacent keys have a cubic C1
# crossfade with unit partition and compact support. Deltas live in the
# proximal frame so that turning the trunk or rotating the humerus carries them.
def influences(theta, knots):
    i = np.searchsorted(knots, theta)
    if not i:
        return
    if i == len(knots):
        yield i - 1, 1.0
        return
    t = smooth((theta - knots[i - 1]) / (knots[i] - knots[i - 1]))
    if i > 1:
        yield i - 1, 1 - t
    yield i, t


class Library:
    def __init__(self, rig, keys):
        self.rig = rig
        self.keys = keys

    def save(self, path):
        payload = {}
        for j, channel, knots, ids, d in self.keys:
            key = f"j{j}_{channel}"
            payload[key + "_index"] = ids.astype("i")
            payload[key + "_delta"] = d.astype("f")
            payload[key + "_angles"] = np.asarray(knots)
        np.savez_compressed(path, **payload)

    @classmethod
    def load(cls, rig, path):
        keys = []
        with np.load(path, allow_pickle=False) as f:
            for name in f.files:
                if not name.endswith("_index"):
                    continue
                key = name[:-6]
                number, channel = key.split("_")
                keys.append(
                    (
                        int(number[1:]),
                        channel,
                        f[key + "_angles"],
                        f[name],
                        f[key + "_delta"].astype(float),
                    )
                )
        return cls(rig, keys)

    def apply(self, v, world):
        for j, channel, knots, ids, d in self.keys:
            basis, forward, side = drivers(self.rig, world, j)
            value = {"forward": forward, "side": side, "reverse": -forward}[channel]
            if value <= knots[0]:
                continue
            f = np.zeros((len(ids), 3))
            for k, gain in influences(value, knots):
                f += gain * d[k - 1]
            v[ids] += f @ basis.T
        return v


class Corrected:
    def __init__(self, field, library):
        self.field = field
        self.library = library
        self.face = field.face
        from selective import Cushions

        self.cushions = Cushions(field)
        from fabric_crease import Creases

        self.creases = Creases(field.rig, field.v, field.triangles)

    def deform(self, xyz, world, response=True):
        v = self.field.deform(xyz, world)
        if response:
            self.library.apply(v, world)
            self.cushions.apply(v, xyz, world)
            self.creases.apply(v, world)
        return v


def open_field(rig, directory):
    directory = Path(directory)
    with np.load(directory / "surface.npz") as f, np.load(
        directory / "binding.npz"
    ) as b:
        field = RestField(
            rig,
            f["rest"],
            f["triangles"],
            f["shells"],
            np.load(directory / "local.npy"),
            b["weights"],
        )
    return Corrected(field, Library.load(rig, directory / "shapes.npz"))
