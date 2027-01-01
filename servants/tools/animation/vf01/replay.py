"""Validate external motion locks and replay a diagnostic surface pair without game registration."""

import argparse
import json
from pathlib import Path
import numpy as np

from . import Frozen, digest
from .harness import verify_flex, verify_keys, verify_pose_stream


def load_motion(folder, tag, names):
    with np.load(folder / (tag + ".npz"), allow_pickle=False) as bank:
        if bank["names"].tolist() != names:
            raise ValueError("Channel order mismatch")
        return bank["poses"]


def audit_bank(root, original, archive, mesh):
    plan = json.loads((root / "planned.json").read_text())
    locks = json.loads((root / "holdout.json").read_text())["cases"]
    flex = load_motion(root, "flex", mesh.names)
    verify_flex(
        plan,
        flex,
        load_motion(original, "poses", mesh.names),
        {a["id"]: a["sha256"] for a in locks},
    )
    actions = load_motion(root, "actions", mesh.names)
    verify_pose_stream(actions, len(mesh.names))
    if not np.array_equal(actions[-1], flex[0]):
        raise ValueError("No closing action neutral")
    originals = dict(mesh.clips)
    for f in sorted(archive.glob("issue*.npz")):
        originals[f.stem[6:].capitalize() or "Survey"] = load_motion(
            archive, f.stem, mesh.names
        )
    keys = json.loads((root / "exposures.json").read_text())["keys"]
    if len(originals) != 11 or verify_keys(keys, actions, originals) != 112:
        raise ValueError("Incomplete action coverage")
    return {"flex": flex, "actions": actions}


def main():
    from native_body import Native

    parser = argparse.ArgumentParser(description=__doc__)
    for key in ["masters", "archive", "original", "root"]:
        parser.add_argument(key, type=Path)
    parser.add_argument(
        "--geometry",
        action="store_true",
        help="Replay and check all per-pose R01 bake receipts",
    )
    args = parser.parse_args()
    mesh = Native(args.masters, "VaultFemale")
    banks = audit_bank(args.root, args.original, args.archive, mesh)
    solver = Frozen(mesh, args.root / "calibration.json")
    seen = set()
    for name, stream in banks.items():
        for pose in stream:
            key = digest(pose.tobytes())
            if key in seen:
                continue
            seen.add(key)
            if not args.geometry:
                continue
            reference = json.loads(
                (args.root / "metrics" / (key[:22] + ".json")).read_text()
            )
            native = mesh.pose(pose)[0]
            surfaces = (native, *solver.pair(pose, native))
            if [digest(v.tobytes()) for v in surfaces] != reference["geometry"]:
                raise ValueError("Different output at " + key)
        print(name, len(stream) - 1, "frames plus endpoint")
    mesh.assert_intact()
    print(
        len(seen),
        "distinct poses",
        "geometry matched" if args.geometry else "motion locks checked",
    )


if __name__ == "__main__":
    main()
