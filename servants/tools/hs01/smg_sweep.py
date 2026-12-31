"""Additional 1/32 joint checks on the stored keys. Not a surface certificate."""

import argparse
import json
from pathlib import Path

import numpy as np

from motion import Motion
from replay import load_fit
from smg_body import project
from smg_track import actions, digit_columns


def sweep(neutral, older, newer):
    g = load_fit(neutral)
    mo = Motion(g)
    out = {}
    for folder in [older, newer]:
        files = sorted(folder.glob("*.npz"))
        z = {p.stem: dict(np.load(p)) for p in files}
        if folder == older:
            old = {t: len(row["x"]) for t, row in z.items()}
        elif old != {t: len(row["x"]) for t, row in z.items()}:
            raise ValueError("Unequal action banks")
        g.points[:] = z["Idle"]["rest"]
        g.offset[1:] = np.einsum(
            "nji,nj->ni", g.A[g.parent[1:]], g.points[1:] - g.points[g.parent[1:]]
        )
        edges = list(actions({k: len(v["x"]) for k, v in z.items()}))
        samples = []
        orig = []
        for act, i, dest, k, mode in edges:
            first, last = z[act], z[dest]
            x = np.linspace(first["x"][i], last["x"][k], 33)[1:-1]
            if first["held"][i] and not last["held"][k]:
                x[:, digit_columns(mo)] = first["socket"][6:]
            samples.append(x)
            orig.extend([first["x"][i]] * len(x))
        x = np.vstack(samples)
        orig = np.array(orig)
        ok, why = mo.inspect(dict(zip(mo.rest, x.T)))[:2]
        y = project(mo, orig, x.copy())
        assert mo.inspect(dict(zip(mo.rest, y.T)))[0].all()
        p, _a = mo.evaluate(dict(zip(mo.rest, y.T)))[:2]
        r = p.reshape(len(edges), 31, 76, 3)
        for j, (act, i, dest, k, mode) in enumerate(edges):
            v = "R04" if folder == older else "R05"
            row = out.setdefault(
                (act, i, dest, k),
                {
                    "actor": newer.name,
                    "action": act,
                    "key": i,
                    "to": dest,
                    "next": k,
                    "kind": mode,
                },
            )
            invalid = np.where(~ok[31 * j : 31 * j + 31])[0] + 1
            row["projections_" + v] = len(invalid)
            row["rawViolationAt32_" + v] = " ".join(map(str, invalid))
            row["reason_" + v] = " ".join(
                k for k, val in why.items() if val[31 * j : 31 * j + 31].any()
            )
            row["minElbow_" + v] = round(
                float(y[31 * j : 31 * j + 31][:, [24, 61]].min()), 3
            )
            row["peakWristFlex_" + v] = round(
                float(abs(y[31 * j : 31 * j + 31][:, [26, 63]]).max()), 3
            )
            row["peakRadial_" + v] = round(
                float(abs(y[31 * j : 31 * j + 31][:, [27, 64]]).max()), 3
            )
            w = np.concatenate([z[act]["p"][i : i + 1], r[j], z[dest]["p"][k : k + 1]])
            for tag, pair in [("wrist", [20, 52]), ("ankle", [42, 74])]:
                row[tag + "PeakStep_mm_" + v] = round(
                    float(
                        np.linalg.norm(np.diff(w[:, pair], axis=0), axis=2).max()
                        * 1.0e3
                    ),
                    3,
                )

    return list(out.values())


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("neutral", type=Path)
    cli.add_argument("older", type=Path)
    cli.add_argument("newer", type=Path)
    args = cli.parse_args()
    print(json.dumps(sweep(args.neutral, args.older, args.newer)))
