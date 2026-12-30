"""Read-only Vault audit of directed rifle transitions, including handoffs.

Run in the render environment with the R16 masters, a candidate containing
both fitted control banks and a new CSV path. Return failure on *any*
surface defect. The diagnostic trajectories do not add animation frames.
"""

import argparse
import csv
import json
from pathlib import Path

import numpy as np

from pauldron import ShellRig
from review_lock import interval
from rig_lock import Lock
from rig_contact import Body, inspect, classify, require_clear
from tracks import load_takes, revision
from rifle_limits import joins

MAIN = dict(Idle=15, Walk=8, Draw=9, Unequip=9, Dodge=8, Raise=5, Lower=6, Fire=8)


def edges():
    for c, n in MAIN.items():
        for i in range(n - 1):
            yield (c, i), (c, i + 1)
    for c in ("Idle", "Walk"):
        yield (c, MAIN[c] - 1), (c, 0)
    yield ("Fire", 1), ("Fire", 6)
    for a, b in [
        ("Draw", "Idle"),
        ("Idle", "Walk"),
        ("Walk", "Idle"),
        ("Idle", "Dodge"),
        ("Dodge", "Idle"),
        ("Idle", "Raise"),
        ("Raise", "Fire"),
        ("Fire", "Lower"),
        ("Lower", "Idle"),
        ("Idle", "Unequip"),
        ("Raise", "Lower"),
        ("Fire", "Raise"),
        ("Unequip", "Draw"),
    ]:
        yield (a, MAIN[a] - 1), (b, 0)
    for i in range(8):
        path = [("Walk", i)] + [("Stop" + str(i), j) for j in range(4)] + [("Idle", 0)]
        yield from zip(path, path[1:])


def audit(masters, source, report, steps=None, reaches=False):
    q = ShellRig(masters, "Vault")
    mesh = Body(q)
    lock = Lock(q)
    takes = {}
    for folder, clips in [("controls", MAIN), ("bridges", {"Stop" + str(i): 4 for i in range(8)})]:
        bank = source / folder / "Vault"
        manifest = json.loads((bank / "manifest.json").read_text())["entries"]
        src = load_takes(bank)
        if {k: len(v) for k, v in src.items()} != {"huntingRifle/" + c: n for c, n in clips.items()}:
            raise ValueError("Missing or unexpected keys")
        for key, take in src.items():
            if manifest[key]["revision"] != revision(take):
                raise ValueError(("Stale control manifest", key))
            takes[key] = take
    joins(q, takes)
    q.restore("huntingRifle/Standing", 0, q.neutral, dict(hands=["rest", "rest"]))
    ref = mesh.vertices(q)[mesh.faces[: mesh.n]].mean(1)

    def read(key):
        c, i = key
        m, r = takes["huntingRifle/" + c][i]
        q.restore("huntingRifle/" + c, i, m, r)
        lock.check(q, m)
        return (m, r), mesh.vertices(q)

    rows = []

    def log(start, end, t, v, events):
        rec, h, _ = inspect(mesh, v)
        mask = classify(mesh, h)
        ids = h[mask["torso_arm"], :2]
        span = np.linalg.norm(ref[ids[:, 0]] - ref[ids[:, 1]], axis=1)
        shared = sum(bool(set(mesh.faces[i]).intersection(mesh.faces[j])) for i, j in ids)
        other = mask["hand_body"] & ~mask["cuff"]
        try:
            require_clear(rec)
            clear = not len(events)
        except ValueError:
            clear = False
        rows.append(
            dict(
                start=start[0],
                i=start[1],
                end=end[0],
                j=end[1],
                fraction=t,
                raw=rec["raw"],
                arm_trunk=len(ids),
                shared_vertex=shared,
                max_arm_rest_span_mm=round(1000 * span.max(initial=0), 3),
                non_cuff_hand_body=int(other.sum()),
                inside=rec["inside"],
                split=rec["split_votes"],
                nested=rec["nested"],
                swept_vertex_face=len(events),
                strict_clear=clear,
            )
        )

    seen = set()
    for index, (a, b) in enumerate(edges()):
        if index % 10 == 0 and not reaches:
            print("Checking transition", index, a, b, flush=True)
        if reaches and (a, b) not in [(("Walk", 7), ("Idle", 0)), (("Stop5", 0), ("Stop5", 1))]:
            continue
        m, x = read(a)
        n, y = read(b)
        for k, z in [(a, x), (b, y)]:
            if k not in seen:
                log(k, ("", ""), 0, z, [])
                seen.add(k)
        high = ("Raise", "Fire", "Lower")
        count = steps if steps is not None else 8 if a[0] in high and b[0] in high else 4
        lead = ("huntingRifle/" + a[0], a[1])
        for t, v, events in interval(q, mesh, lead, m, n, x, y, count, reach=reaches):
            if t < 1:
                lock.check(q, q.stored)
            log(a, b, t, v, events)
    q.audit()
    with report.open("x", newline="") as f:
        w = csv.DictWriter(f, fieldnames=rows[0])
        w.writeheader()
        w.writerows(rows)
    return all(r["strict_clear"] for r in rows)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    for name in ("masters", "source", "report"):
        ap.add_argument(name, type=Path)
    ap.add_argument("--steps", type=int, help="Uniform subdivisions per edge")
    ap.add_argument("--reaches", action="store_true", help="Only probe two guided free-hand paths")
    args = ap.parse_args()
    if not audit(**vars(args)):
        raise SystemExit("REJECTED. See the full intersection report.")
