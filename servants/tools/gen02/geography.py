"""P01–03, P05. Run native.py first. Never copy extracts into the repo."""
import csv
from collections import Counter, defaultdict
from pathlib import Path
import sys

import numpy as np
from scipy import ndimage as nd

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "env01"))
import native as n


def components(mask, square=False):
    lab, count = nd.label(mask.reshape(100, 100) if square else n.grid(mask),
                          None if square else n.HEX)
    return int(count), int(np.bincount(lab.ravel())[1:].max(initial=0))


def read(path):
    with path.open() as f:
        return list(csv.DictReader(f))


def measure(dat, census, panel, out):
    out.mkdir(parents=True, exist_ok=True)
    a = n.Archive(dat)
    cov = {r["ref"]: r for r in read(census / "coverage.csv")}
    families = {r["ref"]: r["family"] for r in read(census / "families.csv")}
    split = {r["family"]: r["split"] for r in read(panel)}
    for r in read(panel):
        if r["split"] == "holdout":
            split[r["family"]] = "holdout"
    names = defaultdict(dict)
    soils = Counter()
    for f in read(census / "floors.csv"):
        if f["plane"] == "floor":
            names[f["ref"]][int(f["id"])] = f["family"]
        soils[f["ref"], f["plane"], f["family"]] += int(f["tiles"])
    table, links = [], []
    for path in a.maps():
        doc = n.Reader(a, path).decode()
        for z, layer in doc["floors"].items():
            ref = f"{Path(path).stem}.{z}"
            row = cov[ref]
            assert doc["sha"] == row["mapSHA"]
            data = np.load(census / "zones" / (ref + ".npz"))
            outdoor, core = [np.unpackbits(data[k]).astype(bool) for k in ("reachable", "core")]
            interior = np.unpackbits(data["interior"]).astype(bool)
            road = np.array([names[ref].get(t & 4095) in ("road", "curb") for t in layer["tiles"]])
            # A road can continue behind barriers or into the scenery.
            strips, length = components(road, True)
            walked = n.tilemask(road) & outdoor
            blocks, big = components(outdoor & ~walked)
            clear = nd.binary_erosion(n.grid(outdoor), n.HEX, iterations=3)[n.RC]
            patches, biggest = components(clear)
            groups = defaultdict(list)
            for o in layer["objects"]:
                if 0x5000010 <= o["pid"] <= 0x5000017 and 0 <= o["hex"] < 40000:
                    groups[tuple(o["detail"])].append(o["hex"])
            for (dest, landing, level, face), cells in groups.items():
                count, size = components(n.vector(cells))
                links.append(dict(ref=ref, source=doc["map"], target=dest, level=level,
                                  kind="map" if dest >= 0 else "special/world", heading=face,
                                  signedLanding=int(0 <= landing < 40000),
                                  triggers=len(cells), runs=count, longest=size))
            family = families[ref]
            fields = ("ref headerIndex codes env survey floorMismatch extraFloor objects tiles "
                      "boundary void roof scroll exit inside blocked water walk extended reachable "
                      "core backdrop margin").split()
            table.append(dict(**{k: row[k] for k in fields}, family=family,
                              split=split.get(family, "unpanelled"), representative=int(ref == family),
                              indoorFlag=int(interior.sum()), open3=int(clear.sum()), clearings=patches,
                              largestClearing=biggest, roadTiles=int(road.sum()), ribbons=strips,
                              largestRibbon=length, roadWalk=int(walked.sum()), fields=blocks,
                              largestField=big, destinations=len(groups)))
    assert len(table) == len(cov)
    n.write(out / "geography.csv", table)
    n.write(out / "connections.csv", links)
    n.write(out / "surface.csv", (dict(ref=k, plane=p, family=f, tiles=v)
                                   for (k, p, f), v in soils.items()))


if __name__ == "__main__":
    measure(*map(Path, sys.argv[1:]))
