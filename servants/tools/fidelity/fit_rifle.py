"""Make a private review bank of fitted shared rifle actions.

Use the render_takes environment and source banks. Each argument after
the output root is Action=bank_root. The output actor directory must be
new. Load the result through render_takes like any registered bank.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from body_motion import Take
from pauldron import ShellRig
from rifle_pose import adjust
from surface import Surface
from tracks import encode, load_takes, revision, write_takes


def carry_clearance(actor, key, i, row):
    """Ease the stock past the padded waist on the lowering arc only."""
    if key != "huntingRifle/Lower" or i not in (1, 2, 3):
        return row
    if actor == "Peasant":
        step = np.array([0.022 if i == 2 else 0.010, 0, 0])
    elif actor == "T51b":
        step = np.array([0.019, 0.020, 0]) * (1.0 if i == 2 else 0.45)
    else:
        return row
    prop = list(row["prop"])
    prop[:3] = (prop[:3] + step).tolist()
    points = dict(row["points"])
    for k in ("grip", "butt", "support", "mount", "muzzle", "tip"):
        if k in points:
            points[k] = (points[k] + step).tolist()
    return dict(row, prop=prop, points=points)


def fit(rig, surface, key, take):
    poses = take.pose.copy()
    rows = list(take.meta)
    for i, (m, row) in enumerate(take):
        if "rifle_hold" in row:
            raise ValueError("Input is already fitted")
        row = carry_clearance(rig.name, key, i, row)
        rig.restore(key, i, m, row)
        if rig.prop is None:
            continue
        poses[i], hold = adjust(rig, surface)
        rows[i] = dict(row, rifle_hold=hold)
        if not np.array_equal(poses[i, np.r_[:4, 12 : len(m)]], m[np.r_[:4, 12 : len(m)]]):
            raise ValueError("Non-arm controller changed")
    return Take(poses, rows, take.source + " + shared rifle overhand review")


def build(masters, actor, output, sources):
    dst = output / actor
    if dst.exists():
        raise FileExistsError(dst)
    q = ShellRig(masters, actor)
    surface = Surface(q)
    banks, entries, results = {}, {}, {}
    for action, bank in sources.items():
        key = "huntingRifle/" + action
        src = bank / actor
        if src not in banks:
            banks[src] = load_takes(src)
        take = banks[src][key]
        entry = json.loads((src / "manifest.json").read_text())["entries"][key]
        if revision(take) != entry["revision"] or entry["mode"] == "withheld registration":
            raise ValueError("Unregistered source " + key)
        new = fit(q, surface, key, take)
        results[key] = new
        entries[key] = dict(
            entry,
            source=new.source,
            revision=revision(new),
            control_revision=revision(new),
            baseline=revision(take),
        )
    dst.mkdir(parents=True)
    write_takes(dst, results)
    (dst / "manifest.json").write_text(encode(dict(actor=actor, entries=entries)) + "\n")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("masters", type=Path)
    p.add_argument("actor")
    p.add_argument("output", type=Path)
    p.add_argument("sources", nargs="+", metavar="Action=bank_root")
    args = p.parse_args()
    build(
        args.masters,
        args.actor,
        args.output,
        {k: Path(v) for k, v in (x.split("=", 1) for x in args.sources)},
    )
