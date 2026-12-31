"""Part supports and orientation diagnostics for the private review."""

import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

import native as n
from study import Pairs, adj, angle, patches, quant, ratio, read, zones
from views import palette, render, scene


def bearings(name, role, h):
    # Count every unordered distinct-site pair, including ties, within 2 steps.
    h = np.unique(h)
    pairs = cKDTree(n.XY[h]).query_pairs(2.01, output_type="ndarray")
    v = n.XY[h[pairs[:, 0]]] - n.XY[h[pairs[:, 1]]]
    counts = np.bincount(np.rint(angle(v) / 30).astype(int) % 6, minlength=6)
    for i, c in enumerate(counts):
        yield dict(
            ref=name,
            role=role,
            angle=i * 30,
            pairs=c,
            total=len(v),
            fraction=ratio(c, len(v)),
        )


def run(dat, ce, root):
    conditional = []
    data = root / "data"
    bank = n.Bank(dat)
    palette(bank, ce)
    panel = {x["ref"]: x for x in read(data / "panel.csv") if x["split"] != "inventory"}
    floor = {int(x["id"]): x["family"] for x in read(data / "floors.csv")}
    obs = defaultdict(list)
    for x in read(data / "scenery.csv"):
        if not int(x["hidden"]) and x["role"] != "control":
            obs[x["ref"]].append(x)
    orient, parts, context, patch = [], [], [], []
    for key, ls in obs.items():
        for x in ls:
            if x["role"] not in ("shadow", "cliff"):
                continue
            code = re.sub("[0-9]+$", "", x["art"])
            h = int(x["hex"])
            # Proximity flags candidate supports. It does not certify an assembly.
            for y in ls:
                if x is y or not y["art"].startswith(code):
                    continue
                j = int(y["hex"])
                if np.linalg.norm(n.XY[h] - n.XY[j]) <= 16:
                    parts.append(
                        dict(
                            ref=key,
                            at=x["at"],
                            art=x["art"],
                            role=x["role"],
                            other=y["at"],
                            candidate=y["art"],
                            dq=n.Q[j] - n.Q[h],
                            dr=n.R[j] - n.R[h],
                            x=n.PX[j] - n.PX[h],
                            y=n.PY[j] - n.PY[h],
                        )
                    )
        if key not in panel:
            continue
        m = zones(data, key)
        orient += list(bearings(key, "available", n.H[m["core"]]))
        for role in n.NATURE:
            group = [x for x in ls if x["role"] == role]
            if not group:
                continue
            h = np.array([int(x["hex"]) for x in group])
            core = h[m["core"][h]]
            orient += list(bearings(key, role, core))
            context.append(
                dict(
                    ref=key,
                    role=role,
                    n=len(h),
                    core=len(core),
                    onWalk=sum(m["walk"][core]),
                    wideWalk=sum(m["extended"][h]),
                    atMargin=sum(m["margin"][h]),
                    nearBackdrop=sum(m["backdrop"][h]),
                    sameHex=len(core) - len(set(core)),
                    faces=len(set(x["facing"] for x in group)),
                    support=" ".join(
                        f"{k}={v}"
                        for k, v in Counter(
                            floor.get(int(x["floor"]), "void")
                            for x in group
                            if m["core"][int(x["hex"])]
                        ).most_common()
                    ),
                )
            )
        raw = (
            np.array(
                n.Reader(bank.dat, "maps/" + key[:-2] + ".map").decode()["floors"][0][
                    "tiles"
                ]
            )
            & 4095
        )
        families = np.array([floor.get(i, "void") for i in raw] + ["void"])[n.TILE]
        proc = Pairs(m["core"])
        for role in n.NATURE:
            h = np.unique(
                [int(x["hex"]) for x in ls if x["role"] == role and x["zone"] == "core"]
            )
            if len(h) >= 8:
                conditional += list(proc.envelope(key, role, h, strata=families))
        for mode in ["art", "family"]:
            t = {
                tuple(n.UV[i]): bank.tiles[raw[i]] if mode == "art" else floor[raw[i]]
                for i in set(n.TILE[m["core"]])
            }
            blocks = [s for _, s in patches(t)]
            edges = list(adj(t))
            for axis in ["u", "v"]:
                same = [int(i == j) for a, i, j in edges if a == axis]
                patch.append(
                    dict(
                        ref=key,
                        plane=mode,
                        axis=axis,
                        neighbors=len(same),
                        repeat=ratio(sum(same), len(same)),
                        patches=len(blocks),
                        p50=quant(blocks),
                        p90=quant(blocks, 0.9),
                        largest=max(blocks),
                    )
                )
    for table, values in [
        ("conditional", conditional),
        ("bearings", orient),
        ("part_links", parts),
        ("context", context),
        ("directions", patch),
    ]:
        n.write(data / (table + ".csv"), values)
    l = scene(bank, "mountn1")
    render(bank, l, 3384, 130, 1140, 410).save(root / "views" / "joint.png")
    for k, h in [
        ("desert1", 25089),
        ("argarden", 19914),
        ("modgard", 16500),
        ("desert5", 21696),
    ]:
        render(bank, scene(bank, k), n.PX[h] - 155, n.PY[h] - 125, 310, 175).save(
            root / "views" / (k + "-detail.png")
        )


if __name__ == "__main__":
    run(*map(Path, sys.argv[1:]))
