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
from rifle_stance import adjust_stance, weight
from rifle_limits import joins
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


def address(actor, key, i, m, row):
    """Balance the shared hold in world space before fitting either arm.

    Rotate the girdle with the rib cage and share the turn at the waist.
    Preserve the planted legs, look direction and any unarmed anticipation.
    """
    from rig import align, rot

    if not row.get("prop"):
        return m, row
    clip = key.split("/")[-1]
    shell = actor == "T51b"
    amount = 0.50 if shell else 0.82 if actor != "Vault" else 1.0
    c = np.array(row["prop"][:3])
    axes = np.array(row["prop"][3:]).reshape(3, 3)
    turn = np.eye(3)
    step = np.zeros(3)
    pivot = c
    yaw = rest = fire = 0.0
    draw = i if clip == "Draw" else 7 - i if clip == "Unequip" and actor == "Vault" else -1
    if clip == "Idle" and i in (0, 14) or draw == (9 if actor in ("T51b", "Peasant") else 8):
        rest = 1.0
    elif clip.startswith("Stop"):
        rest = (0, 0, 0.12, 0.65)[i]
    elif clip == "Raise":
        rest = (1, 0.36, 0, 0, 0)[i]
        fire = (0, 0, 0.23, 0.65, 1)[i]
    elif clip == "Lower":
        rest = (0, 0, 0.22, 0.68, 1, 1)[i]
        fire = (1, 0.64, 0.16, 0, 0, 0)[i]
    elif clip == "Fire":
        fire = 1.0
    if rest:
        yaw = 9 * rest * amount
        step = np.array([-0.041, 0.018, -0.143]) * rest * amount
        turn = axes @ rot(x=7 * rest * amount, z=4 * rest * amount) @ axes.T
    elif fire:
        # Keep the effect socket fixed throughout the burst and recovery.
        yaw = 14 * fire * amount
        pivot = np.array(row["points"]["muzzle"])
        turn = (
            axes
            @ rot(
                x=9 * fire if shell else 6.1 * fire * amount,
                z=(0.7 if actor == "Peasant" else -1.6) * fire * amount,
            )
            @ axes.T
        )
    elif clip == "Walk":
        yaw = -3 * amount
        step = amount * np.array([-0.009, -0.019, -0.054])
    elif draw in (4, 5, 6, 7) and actor == "Vault":
        yaw = (3, 7, 10, 4)[draw - 4]
        step = np.array(
            [[-0.023, 0, -0.022], [-0.115, -0.038, -0.035], [-0.121, 0.056, 0.04], [-0.109, 0.015, 0.063]]
        )[draw - 4]
        if draw == 5:
            turn = rot(x=14) @ axes @ rot(y=-24) @ axes.T
        if draw == 6:
            turn = align(axes[:, 1], np.array([0.18, -0.735, 0.654])) @ axes @ rot(y=9) @ axes.T
        if draw == 7:
            turn = align(axes[:, 1], np.array([-0.24, 0.54, 0.807]))
    else:
        return m, row
    pose = m.copy()
    torso = rot(z=yaw)
    pose[0, :3, :3] = rot(z=0.32 * yaw) @ pose[0, :3, :3]
    ids = np.r_[1:3, 4:8]
    if row["hands"][1] != "rest":
        ids = np.r_[ids, 8:12]
    pivot_body = m[1, :3, 3]
    pose[ids, :3, :3] = torso @ m[ids, :3, :3]
    pose[ids, :3, 3] = (m[ids, :3, 3] - pivot_body) @ torso.T + pivot_body
    pose[3, :3, 3] += pose[2, :3, 3] - m[2, :3, 3]
    if fire:
        swing = rot(y=10 * fire * amount, z=-10 * fire * amount)
        anchor = pose[4, :3, 3]
        pose[4:8, :3, :3] = swing @ pose[4:8, :3, :3]
        pose[5:8, :3, 3] = (pose[5:8, :3, 3] - anchor) @ swing.T + anchor
    # Let the support shoulder descend and protract with the hand.
    if rest or fire:
        swing = rot(
            x=-3 * fire * amount, y=-amount * (5 * rest + 2 * fire), z=-amount * (6 * rest + 7 * fire)
        )
        anchor = pose[8, :3, 3]
        pose[8:12, :3, :3] = swing @ pose[8:12, :3, :3]
        pose[9:12, :3, 3] = (pose[9:12, :3, 3] - anchor) @ swing.T + anchor

    def move(p):
        return (turn @ (p - pivot) + pivot + step).tolist()

    points = dict(row["points"])
    for name in ("grip", "butt", "support", "mount", "muzzle", "tip"):
        if name in points:
            points[name] = move(points[name])
    prop = move(c) + (turn @ axes).ravel().tolist()
    return pose, dict(row, prop=prop, points=points)


def fit(rig, surface, key, take):
    poses = take.pose.copy()
    rows = list(take.meta)
    for i, (m, row) in enumerate(take):
        if "rifle_hold" in row:
            raise ValueError("Input is already fitted")
        row = carry_clearance(rig.name, key, i, row)
        pose, row = address(rig.name, key, i, m, row)
        rig.restore(key, i, pose, row)
        if rig.prop is None:
            continue
        poses[i], hold = adjust(rig, surface, defer_support=bool(weight(key, i)))
        rows[i] = dict(row, rifle_hold=hold, rifle_yoke=rig.name == "Vault")
        poses[i], rows[i] = adjust_stance(
            rig, key, i, poses[i], rows[i], surface, poses[i - 1] if i else None
        )
        if weight(key, i) and "head" in row["points"]:
            rows[i]["points"]["head"] = (
                np.array(row["points"]["head"]) + poses[i, 3, :3, 3] - m[3, :3, 3]
            ).tolist()
        feet = [14, 15, 18, 19]
        if not np.array_equal(poses[i, feet], m[feet]):
            raise ValueError("Foot controller changed")
    return Take(poses, rows, take.source + " + shared rifle firing and stance review")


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
    joins(q, results)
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
