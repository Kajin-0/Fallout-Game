"""Cold replay a private review bundle. No path to a game or live asset registry."""

import argparse
import json
from pathlib import Path

import numpy as np

from motion import Motion
from replay import load_fit
from smg_track import hold, pose


def verify(neutral, path):
    g = load_fit(neutral)
    with np.load(path, allow_pickle=False) as t:
        xyz = t["rest"]
        if xyz.shape != (76, 3) or not np.isfinite(xyz).all():
            raise ValueError("Bad rest points")
        g.points[:] = xyz
        parents = g.parent[1:]
        g.offset[1:] = np.einsum("nji,nj->ni", g.A[parents], xyz[1:] - xyz[parents])
        mo = Motion(g)
        if list(t["names"]) != list(mo.rest) or t["x"].shape != (len(t["ms"]), 93):
            raise ValueError("Channel order or key count changed")
        if not (np.isfinite(t["ms"]) & (t["ms"] > 0)).all():
            raise ValueError("Bad clock")
        p, a = mo.evaluate(dict(zip(mo.rest, t["x"].T)))[:2]
        np.testing.assert_allclose(p, t["p"], rtol=0, atol=1e-9)
        np.testing.assert_allclose(a, t["a"], rtol=0, atol=1e-9)
        offset = t["socket"]
        for i, (pos, axes) in enumerate(zip(p, a)):
            if t["held"][i]:
                np.testing.assert_allclose(
                    pose(*hold(pos, axes, offset)), t["pose"][i], rtol=0, atol=1e-9
                )
            count = t["count"][i]
            if count not in (0, 1, 2):
                raise ValueError("Invalid part count")
            for row in t["mag"][i, : max(1, count)]:
                pose(row[:3], row[3:].reshape(3, 3))
        return len(p)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("neutral", type=Path)
    parser.add_argument("candidate", type=Path)
    opt = parser.parse_args()
    files = sorted(opt.candidate.glob("*/*.npz"))
    if not files:
        raise ValueError("No actor subfolders")
    total = sum(verify(opt.neutral, p) for p in files)
    print(json.dumps({"sets": len(files), "keys": total}))


if __name__ == "__main__":
    main()
