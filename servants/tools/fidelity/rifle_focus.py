"""Vault R16 rifle review, starting with the final locked P05.5 controls.

The private direction calibration and fitted angles live with the controls.
No scope outside Raise, Fire and Lower. Refuse publication of self-contact.
Run rifle_intervals separately on the private diagnostic for motion checks.
"""

import argparse
import json
from pathlib import Path
import numpy as np

from body_motion import Take
from pauldron import ShellRig
from review_lock import validate
from rig import align, rot, unit
from rig_contact import Body, require_clear
from rig_lock import Lock, forward
from rifle_limits import joins
from rifle_sight import Sight, frame
from rifle_stance import blend, elbow, rotate
from tracks import encode, load_takes, revision, write_takes

# Gaze acquires before the first discharge. The second column eases the
# weight shift in and out while leaving the ready handoffs untouched.
WEIGHTS = {
    "Raise": [(0, 0), (0.54, 0), (0.83, 0.20), (0.95, 0.63), (1, 0.9)],
    "Fire": [(1, 1)] * 8,
    "Lower": [(1, 0.8), (0.92, 0.63), (0.8, 0.21), (0.54, 0), (0, 0), (0, 0)],
}


def address(q, sight, pose, mix, angles):
    """Split chest-to-head rotation at the neck. Recompute the line of
    sight from the moving eye midpoint, independent of the weapon axis."""
    gaze, amount = mix
    m = pose.astype(float)
    m[0, :3, 3] += np.array(angles["root_mm"]) * amount * 0.001
    tilt = amount * angles["back"]
    m[0, :3, :3] = rot(x=tilt * 0.45) @ m[0, :3, :3]
    m[1, :3, :3] = rot(x=tilt, z=angles["turn"], y=angles["bank"]) @ m[1, :3, :3]
    chest = m[1, :3, :3] @ q.zero[1, :3, :3].T
    target = frame(sight.target - q.p[3]) @ sight.neutral.T
    for _ in range(3):
        neck = rot(*angles["neck"]) @ blend(chest, target, 0.54)
        m[2, :3, :3] = blend(q.d[2], neck, gaze) @ q.zero[2, :3, :3]
        m[3, :3, :3] = blend(q.d[3], target @ rot(*angles["head"]), gaze) @ q.zero[3, :3, :3]
        m = forward(m, q.zero)
        target = frame(sight.rays(m)[2]) @ sight.neutral.T
    return m


def refit(q, pose, m, angles):
    """Retain planted ankle and grip frames. Use the incoming elbow and
    knee positions to select the bend side of the two-link solutions."""
    p = q.p

    def segment(j, a, b, spin=0):
        m[j, :3, 3] = a
        R = align(p[j + 1] - p[j], b - a) @ pose[j, :3, :3]
        m[j, :3, :3] = rotate(b - a, np.deg2rad(spin)) @ R if spin else R

    for j in (12, 16):
        hip = m[j, :3, 3]
        ankle = p[j + 2]
        knee = elbow(hip, ankle, *q.L[j : j + 2], p[j + 1])
        segment(j, hip, knee)
        segment(j + 1, knee, ankle)
        m[j + 2 : j + 4] = pose[j + 2 : j + 4]

    for j, side in [(5, "right"), (9, "left")]:
        swivel, rise, roll, arc, upper, fore = angles[side]
        base = m[j - 1, :3, 3]
        wrist = p[j + 2]
        # Rise is a dimensionless correction to the clavicle pole.
        v = unit(rot(z=swivel) @ (p[j] - p[j - 1]))
        v[2] += rise
        shoulder = base + q.L[j - 1] * unit(v)
        pole = p[j + 1] + 0.55 * (shoulder - p[j])
        hinge = elbow(shoulder, wrist, *q.L[j : j + 2], pole)
        hinge = shoulder + rotate(wrist - shoulder, np.deg2rad(arc)) @ (hinge - shoulder)
        segment(j - 1, base, shoulder, roll)
        segment(j, shoulder, hinge, upper)
        segment(j + 1, hinge, wrist, fore)
        m[j + 2] = pose[j + 2]


def revise(q, sight, action, i, pose, row, angles):
    mix = WEIGHTS[action][i]
    if not mix[0]:
        return pose, row
    q.restore("huntingRifle/" + action, i, pose, row)
    m = address(q, sight, pose, mix, angles)
    refit(q, pose, m, angles)
    pts = row["points"].copy()
    for name, j in dict(belt=0, elbow5=6, elbow9=10, kneeA=13, kneeB=17).items():
        if name in pts:
            pts[name] = m[j, :3, 3].tolist()
    pts["head"] = (m[3, :3, 3] + m[3, :3, :3] @ pose[3, :3, :3].T @ (pts["head"] - q.p[3])).tolist()
    return m.astype(pose.dtype), dict(row, points=pts)


def export(masters, source, fit, dest, diagnostic=False):
    q = ShellRig(masters, "Vault")
    mesh, lock = Body(q), Lock(q)
    controls = json.loads(fit.read_text())
    sight = Sight(q.zero, controls["landmarks"], controls["target"])
    src = source / "controls" / "Vault"
    dst = dest / "controls" / "Vault"
    entries = json.loads((src / "manifest.json").read_text())["entries"]
    original = load_takes(src)
    if {k: revision(v) for k, v in original.items()} != controls["base"]:
        raise ValueError("Expected exact P05.5 bank")
    revised = dict(original)
    issues = {}
    for key, take in original.items():
        if entries[key]["revision"] != revision(take):
            raise ValueError("Stale source manifest")
        action = key.split("/")[1]
        poses = take.pose.copy()
        rows = take.meta.copy()
        if action in WEIGHTS and len(take) != len(WEIGHTS[action]):
            raise ValueError("Unexpected clock")
        for i, (pose, row) in enumerate(take):
            m, r = pose, row
            if action in WEIGHTS:
                m, r = revise(q, sight, action, i, pose, row, controls["poses"][action][i])
            fixed = [7, 11, 14, 15, 18, 19]
            if not np.array_equal(m[fixed], pose[fixed]) or any(
                row.get(x) != r.get(x) for x in ("prop", "hands", "rifle_hold")
            ):
                raise ValueError("Hand, foot or weapon drift")
            if action == "Fire":
                sight.check(m, 1.0)
            stats = validate(q, mesh, lock, key, i, m, r, poses[i - 1] if i else None)
            try:
                require_clear(stats)
            except ValueError:
                if not diagnostic:
                    raise
                issues[q.tag] = stats
            poses[i] = m
            rows[i] = r
        if action in WEIGHTS:
            new = Take(poses, rows, take.source + " + R16 tracked head and recoil review")
            entries[key].update(
                source=new.source,
                revision=revision(new),
                control_revision=revision(new),
                baseline=revision(take),
            )
            revised[key] = new
    joins(q, revised)
    q.audit()
    dst.mkdir(parents=True)
    write_takes(dst, revised)
    (dst / "manifest.json").write_text(encode(dict(actor="Vault", entries=entries)) + "\n")
    (dst / "collisions.json").write_text(encode(dict(rejected=issues, review_only=True)) + "\n")
    print(len(issues), "main keys rejected by the strict surface check")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("masters", "source", "fit", "dest"):
        parser.add_argument(name, type=Path)
    parser.add_argument("--diagnostic", action="store_true", help="Preserve rejected keys for review")
    export(**vars(parser.parse_args()))
