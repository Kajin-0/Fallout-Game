"""Compare local, mark-centred windows on the six ENV01 family holdouts.

These are synthetic overlays in measurement space, never placement requests.
Each original target anchor gets equal weight. Average over seed and role pin
within anchor. No source screenshots or campaign pages are used.
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

import native as n
from study import zones

# Prespecified comparisons by role. No selection of a best fitting seed.
PANELS = [
    ("desert3", "grass", "seed-pair grass-tongue wind-row grass-islets"),
    ("coast5", "grass", "dune-lip"),
    ("cave3", "tree", "forest-gap"),
    ("geckjunk", "ground", "dust-scuff"),
    ("modinn", "bush", "brush-island"),
    ("vctydwtn", "tree", "green-break"),
]


def measure(window, marks):
    d2 = ((marks[:, None] - window[None, :]) ** 2).sum(-1)
    nearest = np.sqrt(np.sort(d2.min(0))[0])
    assert nearest < 1e-6
    radial = np.linalg.norm(marks, axis=1)
    positive = np.sort(radial)
    return np.array([
        len(marks), 100 * len(marks) / len(window),
        (d2.min(0) > 4.01**2).mean(),
        float(len(marks) > 1 and positive[1] <= 1.01),
    ])


def assess(data, path):
    by_source = defaultdict(list)
    roles = {}
    for row in csv.DictReader((data / "scenery.csv").open()):
        code = row["art"]
        role = row["role"]
        if role == "ground" and code not in ("weed11", "weed12", "weed13"):
            continue
        roles[code] = role
        if row["zone"] == "core":
            by_source[row["ref"], role].append(int(row["hex"]))
    panels = defaultdict(list)
    for line in path.read_text().splitlines():
        row = json.loads(line)
        if "error" not in row:
            panels[row["id"]].append(row)
    result = []
    for site, role, designs in PANELS:
        ref = site + ".0"
        eligible = n.H[zones(data, ref)["core"]]
        anchors = by_source[ref, role]
        assert len(anchors)
        for design in designs.split():
            rows = panels[design]
            assert len(rows) == 24
            for h in anchors:
                offsets = n.XY[eligible] - n.XY[h]
                window = offsets[np.linalg.norm(offsets, axis=1) <= 6.01]
                obs = n.XY[anchors] - n.XY[h]
                obs = obs[np.linalg.norm(obs, axis=1) <= 6.01]
                actual = measure(window, obs)
                votes = []
                for row in rows:
                    xy = np.array([(q+r/2, r*np.sqrt(.75)) for q, r, code in row["pins"]
                                   if roles.get(code) == role])
                    assert len(xy)
                    scores = []
                    for center in xy:
                        marks = xy-center
                        d2 = ((marks[:, None]-window[None, :])**2).sum(-1)
                        scores.append(measure(window, marks[d2.min(1) < 1e-6]))
                    votes.append(np.mean(scores, axis=0))
                out = dict(ref=ref, role=role, design=design, hex=h, area=len(window))
                for k, title in enumerate(("count", "per100", "open4", "neighbor1")):
                    out["source_"+title] = round(actual[k], 6)
                    out["stamp_"+title] = round(float(np.mean(votes, axis=0)[k]), 6)
                result.append(out)
    return result


if __name__ == "__main__":
    data, runs, out = map(Path, sys.argv[1:])
    n.write(out, assess(data, runs))
