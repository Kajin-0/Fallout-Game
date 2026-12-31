"""One spatial pass on each eligible surface. No asset or document export."""

import csv
import json
import sys
from collections import Counter, defaultdict, deque
from itertools import combinations
from pathlib import Path

import numpy as np
from scipy.signal import fftconvolve
from scipy.spatial import cKDTree

import native as n

BASE = "argarden arvillag desert1 desert2 mountn1 cave1 gecksetl vctyctyd vctycocl modgard modmain gstfarm city1".split()
HOLD = "desert3 cave3 geckjunk vctydwtn modinn coast5".split()
CASES = "desert4 desert5 desert8 desert9 mountn3 coast6 modbrah city2 coast1 coast2 cave2".split()
BINS = np.array([1.01, 2.01, 4.01, 8.01, 12.01])


def read(path):
    with path.open() as f:
        return list(csv.DictReader(f))


def zones(out, key):
    with np.load(out / "zones" / (key + ".npz")) as f:
        return {k: np.unpackbits(f[k]).astype(bool) for k in f.files}


def dist(a, b):
    return cKDTree(n.XY[b]).query(n.XY[a])[0] if len(b) else np.full(len(a), np.nan)


def quant(x, p=0.5):
    a = np.asarray(x)
    return (
        round(float(np.quantile(a[np.isfinite(a)], p)), 5)
        if np.isfinite(a).any()
        else ""
    )


def ratio(k, d):
    return round(float(k) / d, 6) if d else ""


def angle(xy):
    return np.mod(np.degrees(np.arctan2(xy[:, 1], xy[:, 0])), 180)


def neighbours(h):
    if len(h) < 2:
        return np.full((2, len(h)), np.nan)
    # Deduplicated pair statistics are separate. NN includes other layers at zero.
    d, j = cKDTree(n.XY[h]).query(n.XY[h], k=2)
    return d[:, 1], np.where(d[:, 1] > 0, angle(n.XY[h[j[:, 1]]] - n.XY[h]), np.nan)


class Pairs:
    """Translation correction for irregular windows on the triangular lattice."""

    def __init__(self, window):
        self.sites = n.H[window]
        a = n.grid(window).astype(float)
        ov = np.rint(fftconvolve(a, a[::-1, ::-1], mode="full"))
        self.base = np.array(a.shape) - 1
        self.ov = ov
        r, q = np.mgrid[-15:16, -15:16]
        lag = np.sqrt(r * r + r * q + q * q)
        use = (lag > 0) & (
            ov[self.base[0] + r, self.base[1] + q] >= 0.1 * len(self.sites)
        )
        self.offsets = np.histogram(lag[use], np.r_[0, BINS])[0]

    def values(self, left, right=None):
        # Directed displacements. For different marks, count each A->B once.
        a = cKDTree(n.XY[left])
        b = a if right is None else cKDTree(n.XY[right])
        p = a.sparse_distance_matrix(b, BINS[-1], output_type="ndarray")
        i = left[p["i"]]
        j = (left if right is None else right)[p["j"]]
        ow = self.ov[self.base[0] + n.R[i] - n.R[j], self.base[1] + n.Q[i] - n.Q[j]]
        m = len(self.sites)
        valid = (ow >= 0.1 * m) & (i != j)
        d = p["v"][valid]
        raw = np.histogram(d, np.r_[0, BINS])[0]
        s = np.histogram(d, np.r_[0, BINS], weights=1 / ow[valid])[0]
        count = len(left) * (len(left) - 1 if right is None else len(right))
        g = np.divide(
            m * (m - 1) * s,
            self.offsets * count,
            out=np.full_like(s, np.nan),
            where=self.offsets > 0,
        )
        return raw, g

    def envelope(self, ref, k, h, second=None, reps=99, strata=None):
        seed = int(n.digest((ref + k).encode())[:8], 16)
        rng = np.random.default_rng(seed)
        raw, g = self.values(h, second)
        samples = []
        if strata is not None:
            pools = [
                (self.sites[strata[self.sites] == v], size)
                for v, size in Counter(strata[h]).items()
            ]
        for _ in range(reps):
            if strata is not None:
                draw = np.concatenate(
                    [rng.choice(pool, size, replace=False) for pool, size in pools]
                )
                z = self.values(draw)[1]
            elif second is None:
                z = self.values(rng.choice(self.sites, len(h), replace=False))[1]
            else:
                idx = rng.permutation(np.r_[h, second])
                z = self.values(idx[: len(h)], idx[len(h) :])[1]
            samples.append(z)
        for i, value in enumerate(g):
            if not np.isfinite(value):
                continue
            x = np.array(samples)[:, i]
            yield dict(
                ref=ref,
                marks=k,
                seed=seed,
                simulations=reps,
                null="fixed floor family totals"
                if strata is not None
                else "label shuffle"
                if second is not None
                else "uniform without replacement",
                a=len(h),
                b=len(second) if second is not None else "",
                upper=round(BINS[i] - 0.01),
                lags=self.offsets[i],
                directed=raw[i],
                g=round(value, 5),
                lo=quant(x, 0.025),
                median=quant(x),
                hi=quant(x, 0.975),
                lowerRank=ratio(1 + sum(x <= value), reps + 1),
                upperRank=ratio(1 + sum(x >= value), reps + 1),
            )


def route(walk, start, goals):
    # One minimal graph path per side to the reachable position nearest a port.
    if not walk.any() or not len(goals):
        return []
    ids = n.H[walk]
    graph = cKDTree(n.XY[ids])
    parent = {start: None}
    fringe = deque([start])
    while fringe:
        i = fringe.popleft()
        for j in sorted(ids[graph.query_ball_point(n.XY[i], 1.01)]):
            if j not in parent:
                fringe.append(j)
                parent[j] = i
    tips = ids[graph.query(n.XY[goals])[1]]
    result = set()
    for side in [n.PX, n.PY]:
        for j in [tips[side[tips].argmin()], tips[side[tips].argmax()]]:
            while j in parent and j not in result:
                result.add(j)
                j = parent[j]
    return sorted(result)


def adj(tile):
    for (u, v), value in tile.items():
        for axis, (du, dv) in [("u", (1, 0)), ("v", (0, 1))]:
            other = tile.get((u + du, v + dv))
            if other is not None:
                yield axis, value, other


def patches(tile):
    todo = set(tile)
    while todo:
        x = todo.pop()
        found = [x]
        for u, v in found:
            for y in ((u + 1, v), (u - 1, v), (u, v + 1), (u, v - 1)):
                if y in todo and tile[y] == tile[x]:
                    todo.remove(y)
                    found.append(y)
        yield tile[x], len(found)


def mapper(examples, out):
    rows = json.loads(examples.read_text())
    universe = Counter(
        (i["land"], o["art"], o["x"], o["y"]) for i in rows for o in i["pins"]
    )
    measures = []
    pins = []
    for m in rows:
        key = m["id"]
        tile = {tuple(map(int, k.split(","))): v for k, v in m["tiles"]}
        edges = list(adj(tile))
        a = [p for p in m["pins"] if p["key"].startswith("edge-")]
        for p in m["pins"]:
            pins.append(
                dict(
                    card=key,
                    **p,
                    coincident=universe[m["land"], p["art"], p["x"], p["y"]],
                )
            )
        measures.append(
            dict(
                card=key,
                **{
                    k: m[k]
                    for k in (
                        "land",
                        "stream",
                        "seed",
                        "area",
                        "connected",
                        "denied",
                        "islands",
                    )
                },
                edgePins=len(a),
                edgeHash=n.digest(
                    json.dumps([(p["art"], p["x"], p["y"]) for p in a]).encode()
                ),
                detail=sum(p["verge"] for p in m["pins"]),
                tufts=sum(p["key"].startswith("tuft-") for p in m["pins"]),
                nTiles=len(tile),
                different=len(set(tile.values())),
                repeat=ratio(sum(i == j for _, i, j in edges), len(edges)),
                largest=max(k for _, k in patches(tile)),
                uniquePins=len(set((p["col"], p["row"]) for p in m["pins"])),
                props=len(m["pins"]),
                solid=sum(p["solid"] for p in m["pins"]),
            )
        )
    n.write(out / "generated.csv", measures)
    n.write(out / "generated_pins.csv", pins)


def cluster(h, radius=2.01):
    g = cKDTree(n.XY[h])
    todo = set(range(len(h)))
    while todo:
        comp = [todo.pop()]
        for i in comp:
            for j in g.query_ball_point(n.XY[h[i]], radius):
                if j in todo:
                    todo.remove(j)
                    comp.append(j)
        yield comp


def analyze(dat, out, examples):
    mapper(examples, out)
    bank = n.Bank(dat)
    fam = {x["ref"]: x["family"] for x in read(out / "families.csv")}
    assert len({fam[k + ".0"] for k in BASE + HOLD}) == len(BASE + HOLD)
    samples = defaultdict(list)
    for row in read(out / "coverage.csv"):
        key = row["ref"]
        k, z = key.split(".")
        if not int(row["core"]):
            continue
        masks = zones(out, key)
        core = masks["core"]
        walk = masks["walk"]
        seed = int(row["seed"])
        eligible = n.H[core]
        a = bank.dat
        l = n.Reader(a, "maps/" + k + ".map").decode()["floors"][int(z)]
        split = (
            (
                "baseline"
                if k in BASE
                else "holdout"
                if k in HOLD
                else "case"
                if k in CASES
                else "inventory"
            )
            if z == "0"
            else "inventory"
        )
        panel = split != "inventory"
        if panel:
            print(key, flush=True)
        grid = np.array(l["tiles"]) & 4095
        tile = {tuple(n.UV[t]): bank.tiles[grid[t]] for t in set(n.TILE[core])}
        mat = {i: n.family(v) for i, v in tile.items()}
        adjac = list(adj(tile))
        for mode, field in [("frame", tile), ("family", mat)]:
            for (axis, x, y), v in Counter(adj(field)).items():
                samples["adjacency"].append(
                    dict(ref=key, mode=mode, axis=axis, src=x, dst=y, n=v)
                )
            for (art, size), v in Counter(patches(field)).items():
                samples["patches"].append(
                    dict(ref=key, mode=mode, art=art, size=size, count=v)
                )
        objects = [
            o for o in l["objects"] if 0 <= o["hex"] < 40000 and not o["flags"] & 1
        ]
        features = defaultdict(list)
        scenery = []
        for o in objects:
            h = o["hex"]
            if o["pid"] >> 24 == 3:
                features["structure"].append(h)
            if o["pid"] >> 24 != 2:
                continue
            info = bank.describe(o["pid"], o["fid"], o["dir"], o["frame"])
            role = info["role"]
            if role == "cliff":
                features["cliff"].append(h)
            if role in ("door", "stairs", "up", "down", "lift"):
                features["entrance"].append(h)
            if role == "water":
                features["water"].append(h)
            if role in n.NATURE:
                scenery.append((o, info))
        features["entrance"] += list(n.H[masks["exit"]])
        features["structure"] += list(n.H[masks["roof"]])
        features["water"] += list(
            n.H[
                n.tilemask(
                    np.array(
                        [bank.tiles[i].startswith(("shore", "seas")) for i in grid]
                    )
                )
            ]
        )
        features["road"] = list(
            n.H[n.tilemask(np.array([bank.tiles[i].startswith("road") for i in grid]))]
        )
        features["route"] = route(walk, seed, features["entrance"]) if panel else []
        features["rim"] = list(n.H[masks["scroll"]])
        if panel:
            for h in features["route"]:
                samples["routes"].append(dict(ref=key, hex=h))
        nature = [(o, i) for o, i in scenery if core[o["hex"]]]
        idx = n.vector(o["hex"] for o, i in nature)
        ds = dist(eligible, n.H[idx])
        ctr = Counter(i["pixelSHA"] for _, i in nature)
        comp = list(cluster(n.H[idx]))
        stats = dict(
            ref=key,
            env=row["env"],
            family=fam[key],
            split=split,
            core=len(eligible),
            walk=int((core & walk).sum()),
            tiles=len(tile),
            frames=len(set(tile.values())),
            sameFloor=ratio(sum(i == j for _, i, j in adjac), len(adjac)),
            sameFamily=ratio(sum(i == j for _, i, j in adj(mat)), len(adjac)),
            nature=len(nature),
            occupied=idx.sum(),
            per100=ratio(len(nature) * 100, len(eligible)),
            open4=ratio(sum(ds > 4.01) if idx.any() else len(eligible), len(eligible)),
            art=len(ctr),
            dominant=ratio(max(ctr.values(), default=0), len(nature)),
            clusters=len(comp),
            largest=max(map(len, comp), default=0),
            singleton=sum(len(c) == 1 for c in comp),
            **{r: sum(i["role"] == r for _, i in nature) for r in n.NATURE},
        )
        samples["panel"].append(stats)
        if panel:
            for j, group in enumerate(comp):
                h = n.H[idx][group]
                samples["clusters"].append(
                    dict(
                        ref=key,
                        id=j,
                        sites=len(h),
                        spanX=np.ptp(n.PX[h]),
                        spanY=np.ptp(n.PY[h]),
                        hexes=" ".join(map(str, h)),
                        parts=" ".join(i["art"] for o, i in nature if o["hex"] in h),
                    )
                )
        all_sites = {}
        for role in ("any", *n.NATURE):
            use = [(o, i) for o, i in nature if role == "any" or role == i["role"]]
            h = np.array([o["hex"] for o, i in use], int)
            sig = np.unique(h)
            all_sites[role] = sig
            nn, theta = neighbours(h)
            arts = [i["pixelSHA"] for _, i in use]
            samples["spacing"].append(
                dict(
                    ref=key,
                    role=role,
                    core=len(eligible),
                    placed=len(use),
                    sites=len(sig),
                    allZones=sum(role in ("any", i["role"]) for o, i in scenery),
                    backdrop=sum(
                        masks["backdrop"][o["hex"]] and role in ("any", i["role"])
                        for o, i in scenery
                    ),
                    edge=sum(
                        masks["edge"][o["hex"]] and role in ("any", i["role"])
                        for o, i in scenery
                    ),
                    per100=ratio(len(use) * 100, len(eligible)),
                    nn10=quant(nn, 0.1),
                    nn50=quant(nn),
                    nn90=quant(nn, 0.9),
                    w50=quant([i["inkW"] for _, i in use]),
                    h50=quant([i["inkH"] for _, i in use]),
                    ink50=quant([i["ink"] for _, i in use]),
                    arts=len(set(arts)),
                    blocking=sum(n.is_solid(o) for o, i in use),
                    stacks=len(h) - len(sig),
                    sameNN=quant(
                        [
                            x
                            for art in set(arts)
                            for x in neighbours(h[np.array(arts) == art])[0]
                        ]
                    ),
                )
            )
            for j, (o, i) in enumerate(use):
                if role != "any":
                    samples["neighbours"].append(
                        dict(
                            ref=key,
                            at=o["at"],
                            role=role,
                            hex=o["hex"],
                            art=i["art"],
                            dir=o["dir"],
                            nearest=quant([nn[j]]),
                            angle=quant([theta[j]]),
                        )
                    )
        if not panel:
            continue
        for name, anchors in features.items():
            if not len(anchors):
                continue
            d = dist(eligible, anchors)
            for role, sig in all_sites.items():
                if not len(sig):
                    continue
                within = d[np.isin(eligible, sig)]
                samples["distances"].append(
                    dict(
                        ref=key,
                        feature=name,
                        role=role,
                        targets=len(set(anchors)),
                        n=len(sig),
                        median=quant(within),
                        coreMedian=quant(d),
                        near2=ratio(sum(within <= 2.01), len(sig)),
                        available2=ratio(sum(d <= 2.01), len(d)),
                        p10=quant(within, 0.1),
                        p90=quant(within, 0.9),
                    )
                )
        if len(eligible) < 80:
            continue
        proc = Pairs(core)
        for r, h in all_sites.items():
            if len(h) >= 8:
                samples["g"].extend(proc.envelope(key, r, h))
        for i, j in combinations(n.NATURE, 2):
            left, right = all_sites[i], all_sites[j]
            x, y = np.setdiff1d(left, right), np.setdiff1d(right, left)
            samples["layers"].append(
                dict(
                    ref=key,
                    a=i,
                    b=j,
                    overlap=len(left) - len(x),
                    aOnly=len(x),
                    bOnly=len(y),
                    aToB=quant(dist(left, right)),
                )
            )
            if min(len(x), len(y)) >= 6:
                samples["g"].extend(proc.envelope(key, i + "+" + j, x, y))
    for name, rows in samples.items():
        n.write(out / (name + ".csv"), rows)


if __name__ == "__main__":
    analyze(*map(Path, sys.argv[1:]))
