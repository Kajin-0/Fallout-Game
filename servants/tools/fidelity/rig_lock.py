"""Rotation-only animation of the registered standing frame. Units are metres."""

import hashlib
import json
import numpy as np
from scipy.spatial.transform import Rotation
from rigid_source import fingerprint

PARENT = np.array([-1, 0, 1, 2, 1, 4, 5, 6, 1, 8, 9, 10, 0, 12, 13, 14, 0, 16, 17, 18])


def rotation(r):
    return Rotation.from_matrix(r).as_matrix()


def relative(m):
    return np.linalg.inv(m[PARENT[1:]]) @ m[1:]


def errors(m, reference):
    delta = relative(m)[:, :3, 3] - relative(reference)[:, :3, 3]
    return np.linalg.norm(delta, axis=1) * 1000


def forward(m, reference):
    m = m.copy().astype("d")
    m[:, :3, :3] = rotation(m[:, :3, :3])
    offset = relative(reference)[:, :3, 3]
    for i, j in enumerate(PARENT[1:], 1):
        m[i, :3, 3] = m[j, :3, 3] + m[j, :3, :3] @ offset[i - 1]
    return m


def sample(a, b, t, reference=None):
    """Slerp parent-relative rotations. For unlocked controls also
    interpolate the measured translation errors, so tests retain drift."""

    def local(x):
        return np.concatenate([x[:1], relative(x)])

    L, R = local(a.astype("d")), local(b.astype("d"))
    d = Rotation.from_matrix(R[:, :3, :3] @ L[:, :3, :3].transpose(0, 2, 1))
    m = (1 - t) * L + t * R
    m[:, :3, :3] = Rotation.from_rotvec(d.as_rotvec() * t).as_matrix() @ rotation(L[:, :3, :3])
    if reference is not None:
        m[1:, :3, 3] = relative(reference)[:, :3, 3]
    for i, j in enumerate(PARENT[1:], 1):
        m[i] = m[j] @ m[i]
    return m


class Lock:
    def __init__(self, q):
        if q.name != "Vault":
            raise ValueError("Requires the registered male Vault rig")
        root = q.root
        known = {
            p: h
            for h, p in (
                line.split("  ", 1) for line in (root / "SOURCE.sha256").read_text().splitlines()
            )
        }
        for path in ["registered/Vault.npz", "controls/Vault-R16.npz"]:
            with (root / path).open("rb") as f:
                if hashlib.file_digest(f, "sha256").hexdigest() != known[path]:
                    raise ValueError(path)
        q.source.verify_files()
        scene = json.loads((root / "registered/Vault-scene.json").read_text())
        with np.load(root / "registered/Vault-skin.npz") as data:
            names = data["names"].tolist()
            self.zero = data["zero"].astype("d")
            self.bind = data["bind"].astype("d")
            self.weights = fingerprint(data["weights"][q.source.body])
        bones = scene["bones"]
        parents = [names.index(bones[n]["parent"]) if bones[n]["parent"] else -1 for n in names]
        rest = np.array([bones[n]["rest"] for n in names])
        if not np.array_equal(parents, PARENT) or np.max(abs(rest - self.bind)) > 3e-6:
            raise ValueError("R16 hierarchy or rest transform mismatch")
        self.names = names
        self.check_source(q)

    def check_source(self, q):
        q.source.assert_intact()
        if not (
            q.name == "Vault"
            and q.names == self.names
            and q.scale == 1
            and not q.dq
            and np.array_equal(q.zero, self.zero)
            and np.array_equal(q.neutral, self.bind)
            and np.array_equal(q.home, self.zero[:, :3, 3])
            and np.allclose(q.bind, np.linalg.inv(self.bind), atol=1e-12, rtol=0)
            and np.array_equal(q.faces, q.source.faces)
            and np.array_equal(q.v, q.source.v[q.source.body])
            and fingerprint(q.w) == self.weights
        ):
            raise ValueError("Registered source changed")

    def check(self, q, m):
        self.check_source(q)
        R = m[:, :3, :3].astype("d")
        if (
            not np.isfinite(m).all()
            or not np.all(m[:, 3] == [0, 0, 0, 1])
            or np.max(abs(R.transpose(0, 2, 1) @ R - np.eye(3))) > 3e-6
            or np.min(np.linalg.det(R)) <= 0
            or errors(m.astype("d"), self.zero).max() > 0.002
            or q.ease_yoke
            or q.support_blend
        ):
            raise ValueError("Scale, shear, reflection, displaced pivot or weapon skin override")
