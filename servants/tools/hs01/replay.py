"""Rebuild FK from a privately fitted numeric neutral. Requires NumPy and SciPy."""

import argparse
from pathlib import Path
from types import SimpleNamespace
import numpy as np
from kinematics import Skeleton
from motion import Motion
from stress import check, stress
from exercises import exercises, sample


def load_fit(path):
    with np.load(path, allow_pickle=False) as f:
        names = f["names"].tolist()
        nodes = []
        for i, (name, parent, point, a) in enumerate(
            zip(names, f["parent"], f["points"], f["world_basis"])
        ):
            # Only the axial families share a fixed up-axis.
            family = "spine" if "." not in name else "limb"
            nodes.append(
                SimpleNamespace(
                    name=name, parent=names[parent] if i else "", point=point, tip=None, family=family
                )
            )
        for j, t in zip(f["tip_ids"], f["tip_local"]):
            nodes[j].tip = nodes[j].point + f["world_basis"][j] @ t
        rig = Skeleton(nodes)
        np.testing.assert_allclose(rig.A, f["world_basis"], atol=1e-12)
        np.testing.assert_allclose(rig.offset, f["local_origin"], atol=1e-12)
        np.testing.assert_allclose(rig.local, f["local_basis"], atol=1e-12)
        return rig


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fit", type=Path)
    parser.add_argument("--pose", type=int, choices=range(1, len(exercises()) + 1))
    parser.add_argument("--phase", type=float, default=0.5)
    args = parser.parse_args()
    rig = load_fit(args.fit)
    mo = Motion(rig)
    if args.pose:
        if not 0 <= args.phase <= 1:
            parser.error("Phase must be in [0,1]")
        label, _, goal, *_ = exercises()[args.pose - 1]
        p, a, _, _ = mo.evaluate(sample(mo.rest, goal, args.phase))
        print(label, "at", args.phase)
        for name, j in rig.index.items():
            print(name, *p[0, j], *a[0, j].ravel())
    else:
        print("Neutral error", rig.neutral_test())
        print(len(check(mo)), "directed tests")
        rows, worst = stress(mo)
        print(sum(r["decision"] == "accepted" for r in rows), "accepted of", len(rows))
        print(sum(bool(r["flags"]) for r in rows), "accepted with clearance flags")
        print(worst)


if __name__ == "__main__":
    main()
