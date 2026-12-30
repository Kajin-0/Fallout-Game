"""Regression checks for privately fitted shared rifle control banks.

Run alongside check_rifle.py --overhand. Supply the registered masters,
two private candidate roots and the original sight calibration JSON.
The comparison does not load images or publish the fitted controls.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from pauldron import ShellRig
from props import model
from rig_lock import Lock
from rifle_sight import Sight
from tracks import load_takes, revision


def require(condition, *context):
    if not condition:
        raise ValueError(context)


def check_row(old, new, label, tip):
    pose, row = old
    fitted, data = new
    require(np.array_equal(pose[[0, *range(12, 20)]], fitted[[0, *range(12, 20)]]), *label, "stance")
    for field in ("hands", "event"):
        require(row.get(field) == data.get(field), *label, field)
    original = row.get("rifle_hold", {})
    expected = dict(original)
    if "9" in original:
        expected["9"] = [*original["9"], True]
    require(data.get("rifle_hold", {}) == expected, *label, "grip or release")
    if not row.get("prop"):
        require(not data.get("prop") and np.array_equal(pose, fitted), *label, "absent prop")
        return 0
    prop = np.asarray(data["prop"])
    basis = prop[3:].reshape(3, 3)
    require(
        np.allclose(basis.T @ basis, np.eye(3), atol=2e-6) and np.linalg.det(basis) > 0, *label, "scale"
    )
    target = np.asarray(row["points"]["muzzle"])
    require(np.array_equal(target, data["points"]["muzzle"]), *label, "cue")
    error = np.linalg.norm(prop[:3] + basis @ tip - target)
    require(error < 1e-5, *label, "muzzle", error)
    return 1


def audit(args):
    vertices, faces, colors = model("huntingRifle")
    tip = vertices[vertices[:, 1] > vertices[:, 1].max() - 1e-6].mean(axis=0)
    calibration = json.loads(args.calibration.read_text())
    counts = {}
    for name in args.actors:
        rig = ShellRig(args.masters, name)
        lock = Lock(rig) if name == "Vault" else None
        if lock:
            sight = Sight(rig.zero, calibration["landmarks"], calibration["target"])
        require(
            all(
                np.array_equal(a, b)
                for a, b in zip(model("huntingRifle", name), (vertices, faces, colors), strict=True)
            ),
            name,
            "outfit override",
        )
        for folder in ("controls", "bridges"):
            a, b = [root / folder / name for root in (args.baseline, args.candidate)]
            if folder == "bridges" and not (a.exists() or b.exists()):
                continue
            meta, current = [json.loads((d / "manifest.json").read_text())["entries"] for d in (a, b)]
            before, after = load_takes(a), load_takes(b)
            require(before.keys() == after.keys() and before, name, folder, "clips")
            count = total = 0
            for key, take in before.items():
                require(current[key]["clock"] == meta[key]["clock"], name, key, "clock")
                require(current[key]["revision"] == revision(after[key]), name, key, "revision")
                for i, (old, new) in enumerate(zip(take, after[key], strict=True)):
                    count += check_row(old, new, (name, key, i), tip)
                    total += 1
                    rig.restore(key, i, *new)
                    rig.deform()
                    if lock:
                        lock.check(rig, new[0])
                        if key == "huntingRifle/Fire":
                            sight.check(new[0], 1.0)
            counts[name, folder] = count
            print(name, folder, count, "bearing keys of", total, flush=True)
        rig.audit()
    print("Total bearing keys", sum(counts.values()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("masters", "baseline", "candidate", "calibration"):
        parser.add_argument(key, type=Path)
    parser.add_argument("actors", nargs="+")
    audit(parser.parse_args())
