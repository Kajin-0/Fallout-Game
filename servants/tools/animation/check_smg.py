"""Offline review check. Supply an external mesh and optional take directories.

Use the same import paths as the human animation baker. No asset is embedded.
"""

import argparse
from copy import deepcopy
import os
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from components import CENTER, assemble, parts, read_pose
from props import model
from smg_review import emission, selected, land_inspection, presentation
from tracks import load_takes


def check(mesh, folders):
    os.environ.pop("SMG_REVIEW_MESH", None)
    sidearm = model("pistol")
    os.environ["SMG_REVIEW_MESH"] = str(mesh.resolve())
    full = model("smg10")
    assert sidearm is model("pistol")
    for skin in ("Vault", "Leather", "Jacket", "Combat", "Metal", "T51b", "Peasant"):
        assert model("smg10", skin) is full
    body, mag = parts()
    for v, indices, pigment in (body, mag, full):
        assert len(indices) == len(pigment) and len(indices) > 0
        assert not v.flags.writeable and not indices.flags.writeable
        assert not pigment.flags.writeable
    # The visual light follows the actual front rim in the hand frame.
    v = body[0]
    lip = v[v[:, 1] >= v[:, 1].max() - 1e-6]
    np.testing.assert_allclose(lip.mean(axis=0), emission(selected()), atol=1e-5)
    rot = np.array([[0., 0., 1.], [1., 0., 0.], [0., 1., 0.]])
    p = np.array([1., -1., 2.])
    sample = dict(prop=[*p, *rot.ravel()], points=dict(muzzle=[0.] * 3))
    point = presentation("smg10/Fire", sample)["points"]["muzzle"]
    np.testing.assert_allclose(point, (lip @ rot.T + p).mean(axis=0))
    assert sample["points"]["muzzle"] == [0.] * 3
    seated = [*(p + rot @ CENTER), *rot.ravel()]
    q = SimpleNamespace(prop=("smg10", p, rot), magazine=seated)
    v, f, c = assemble(q)
    np.testing.assert_allclose(v, full[0] @ rot.T + p, atol=1e-6)
    np.testing.assert_array_equal(f, full[1])
    np.testing.assert_array_equal(c, full[2])
    q.fresh = seated
    q.magazine = [seated[0] + 1, *seated[1:]]
    x, t, _ = assemble(q)
    u = len(body[0])
    np.testing.assert_allclose(x[:u], v[:u])
    np.testing.assert_allclose(x[u:len(v)], v[u:] + [1, 0, 0])
    np.testing.assert_allclose(x[len(v):], v[u:])
    assert t[len(f):].min() >= len(v)
    for folder in folders:
        take = load_takes(folder)["smg10/Inspect"]
        old = deepcopy([y for _, y in take])
        adjusted = land_inspection(take)
        for i, ((m, row), (matrix, y)) in enumerate(zip(take, adjusted)):
            np.testing.assert_array_equal(m, matrix)
            assert row == old[i]
            if 6 <= i <= 11:
                z, axes = read_pose(y["magazine"])
                height = ((mag[0] - CENTER) @ axes[2] + z[2]).min()
                assert height >= -1e-5 and (i < 11 or abs(height) < 1e-5)
                assert y["points"]["ejected"] == y["magazine"][:3]
                y["magazine"][2] = row["magazine"][2]
                y["points"]["ejected"] = row["points"]["ejected"]
            assert row == y
        print(folder.name, "inspection OK")
    os.environ.pop("SMG_REVIEW_MESH")
    assert selected() is None
    print("Shared routing, muzzle, independent rigid parts and opt-out OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mesh", type=Path)
    parser.add_argument("folders", type=Path, nargs="*")
    args = parser.parse_args()
    check(args.mesh, args.folders)
