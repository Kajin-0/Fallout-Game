"""Read-only, private ENV01 census. Nothing here loads scripts or changes a map."""

import csv
import hashlib
import json
import re
import struct
import sys
from collections import Counter, defaultdict
from functools import lru_cache
from itertools import combinations
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import ConvexHull, Delaunay

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "mapper/survey"))
from archive import Archive, Reader
from convert import pin, safe_id, square
from frames import image_at


def write(path, rows):
    rows = list(rows)
    if not rows:
        raise ValueError(path)
    with path.open("w", newline="") as f:
        w = csv.DictWriter(f, list(dict.fromkeys(k for row in rows for k in row)))
        w.writeheader()
        w.writerows(rows)


def digest(buf):
    return hashlib.sha256(buf).hexdigest()


def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


# Origin is CE tileToScreenXY(199) at (0,0). Hex centres and tile top lefts.
H = np.arange(40000)
Y, X = divmod(H, 200)
U, ODD = divmod(199 - X, 2)
PX = 16 + 48 * U + 32 * ODD + 16 * Y
PY = 8 + 12 * (Y - U)
R = Y - U
Q = 2 * U + ODD
XY = np.column_stack([Q + R / 2, R * np.sqrt(0.75)])
UV = np.column_stack([99 - np.arange(10000) % 100, np.arange(10000) // 100])
TX, TY = UV @ [48, 32] - 16, UV @ [-12, 24] - 2
TU, TV = (3 * (PX + 16) - 4 * (PY - 10)) // 192, (4 * (PY - 10) + PX + 16) // 128
TILE = np.where((TU < 100) & (TV < 100), TV * 100 + 99 - TU, 10000)
HEX = np.array([[0, 1, 1], [1, 1, 1], [1, 1, 0]], bool)
RC = (R + 101, Q + 2)
INDEX = np.full((304, 204), -1)
INDEX[RC] = H


def grid(mask):
    a = np.zeros_like(INDEX, bool)
    a[RC] = mask
    return a


def tilemask(mask):
    return np.r_[mask, False][TILE]


def grow(mask, n=1):
    return nd.binary_dilation(grid(mask), HEX, iterations=n)[RC]


def vector(indices):
    v = np.zeros(40000, bool)
    v[list(indices)] = True
    return v


def role(code, label, sub):
    if code.startswith("block"):
        return "control"
    if label.lower().endswith("shadow"):
        return "shadow"
    if code.startswith(("tree", "tre1000")):
        return "tree"
    if code in (
        "weed01",
        "weed02",
        "weed03",
        "weed04",
        "weed07",
        "weed14",
        "weed24",
        "weed25",
        "weed26",
    ):
        return "grass"
    if code.startswith(("bush", "maryj", "tum1000")):
        return "bush"
    if code.startswith(("corn", "cab1", "cab2")) and re.fullmatch(
        "corn[0-9]+|cab[12]", code
    ):
        return "crop"
    if code in ("cac1000", "cac2000"):
        return "cactus"
    if (
        code.startswith(("rock", "drock", "roks", "mbrocks", "modrock", "slimeis"))
        or code == "weed09"
    ):
        return "rock"
    if code.startswith("mount"):
        return "cliff"
    if code.startswith(("water", "cavwater", "shipwtr")):
        return "water"
    if sub in range(5):
        return ("door", "stairs", "lift", "up", "down")[sub]
    if not label:
        return "unknown"
    # Broad PRO label buckets only. They imply no support or collision.
    for kind, pattern in (
        ("marking", r"graffiti|stripe|symbol|paint|blood"),
        ("sign", r"sign|banner|poster"),
        ("light", r"light|lamp|torch"),
        (
            "structure",
            r"wall|window|arch|beam|entrance|building|support|fence|brace|gate|column|shutter",
        ),
        (
            "furnishing",
            r"chair|table|bed|shelf|shelves|computer|monitor|stove|desk|pew|toilet|sink|show(e)?r|sofa|couch",
        ),
        ("utility", r"pump|pipe|vent|machin|wire|control|forcefield|tank|generator"),
        ("debris", r"junk|trash|wreck|bones|body|rubble|garbage"),
        ("stored", r"box|crate|barrel|locker|cabinet"),
        ("ground", r"goo|dirt|canyon|chasm|hole|road|pavement|sand"),
        ("transport", r"car$|truck|wagon|shuttle|vertibird"),
    ):
        if re.search(pattern, label, re.I):
            return kind
    return "other"


NATURE = ("grass", "bush", "tree", "rock", "crop", "cactus")


def family(name):
    return (
        re.sub(r"\d+$", "", name)
        if not re.match("edg[0-9]|cav[0-9]", name)
        else name[:4]
    )


def environment(k, z, names):
    if not names:
        return "empty"
    if (
        sum(n for t, n in names.items() if t.startswith(("cav", "bld2043")))
        > sum(names.values()) * 0.46
    ):
        return "cavern/interior"
    if z > 0 and not (
        k in ("modinn", "v15ent", "dnslvrun", "raiders1", "cave0", "cave5")
        and z == 1
        or k == "dnslvrun"
        and z == 2
    ):
        return "interior/uncertain"
    if (
        sum(
            v
            for t, v in names.items()
            if t.startswith(("edg", "road", "curb", "shore", "mnt", "gar"))
        )
        < 50
    ):
        return (
            "cavern/interior"
            if any(x.startswith("cav") for x in names)
            else "interior/uncertain"
        )
    for prefix, tag in [
        ("ar", "Arroyo"),
        ("mountn", "mountain"),
        ("bhrndmtn", "mountain"),
        ("cave", "mountain"),
        ("coast", "coast"),
        ("des", "desert"),
        ("bhrnddst", "desert"),
        ("cardes", "desert"),
        ("city", "ruins"),
        ("mod", "Modoc"),
        ("gstfarm", "farm"),
        ("geck", "Gecko"),
        ("vcty", "Vault City"),
        ("sfdock", "harbour"),
        ("rnd", "special"),
    ]:
        if k.startswith(prefix):
            return tag
    return "other exterior"


class Bank:
    def __init__(self, path):
        self.dat = Archive(path)
        self.palette = bytes(
            min(255, round(x * 255 / 63)) for x in self.dat.read("color.pal")[:768]
        )
        self.tiles = [p.split(".")[0] for p in self.dat.lists["art", "tiles"]]

    @lru_cache(None)
    def sprite(self, fid, d=0, f=0):
        path = self.dat.art(fid)
        raw = self.dat.read(path)
        (w, h), delta, ink, count, speed = image_at(raw, d, f)
        if not 0 <= f < count:
            raise ValueError("frame outside range")
        # Static CE placement adds rotation offsets and saved x/y. Animation
        # deltas are separate and must not be added again to the MAP record.
        ox, oy = (
            struct.unpack_from(">h", raw, 10 + 2 * d)[0],
            struct.unpack_from(">h", raw, 22 + 2 * d)[0],
        )
        im = Image.frombytes("P", (w, h), ink)
        im.putpalette(self.palette)
        im.info["transparency"] = 0
        im = im.convert("RGBA")
        bbox = im.getbbox() or (0, 0, 0, 0)
        meta = dict(
            art=Path(path).stem,
            w=w,
            h=h,
            ox=ox,
            oy=oy,
            deltaX=delta[0] - ox,
            deltaY=delta[1] - oy,
            frames=count,
            fps=speed,
            ink=w * h - ink.count(0),
            bbox=" ".join(map(str, bbox)),
            inkW=bbox[2] - bbox[0],
            inkH=bbox[3] - bbox[1],
            frmSHA=digest(raw),
            pixelSHA=digest(struct.pack(">HH", w, h) + ink),
        )
        return im, meta

    @lru_cache(None)
    def describe(self, pid, fid, d, f):
        p = self.dat.proto(pid)
        label = self.dat.description(pid)[0]
        row = dict(
            pid=pid,
            fid=fid,
            facing=d,
            frame=f,
            proto=p["file"],
            defaultFID=p["fid"],
            label=label,
            sub=p["sub"],
        )
        try:
            _, info = self.sprite(fid, d, f)
            row.update(info)
            row["role"] = role(row["art"], label, p["sub"])
        except (IndexError, KeyError, ValueError, struct.error) as exc:
            row.update(role="unknown", art="", error=str(exc))
        row["confidence"] = (
            "reviewed form"
            if row["role"] in NATURE + ("cliff",)
            else "unresolved"
            if row["role"] in ("unknown", "other")
            else "metadata"
        )
        return row


def is_solid(o):
    return ((o["fid"] >> 24) & 15) in (2, 3) and not (o["flags"] & 0x11)


def boundary(barrier, entry):
    # Infer an envelope. Camera limits alone never establish collision.
    b = grid(barrier)
    for gap in (0, 1, 2):
        rim = nd.binary_dilation(b, HEX, iterations=gap) if gap else b
        inside = (nd.binary_fill_holes(rim, structure=HEX) & ~rim)[RC]
        if inside.sum() >= 80 and (inside[entry] or grow(inside, 4)[entry]):
            return (grow(inside, gap) if gap else inside), "ring" + str(gap)
    if (
        barrier.sum() >= 10
        and np.linalg.matrix_rank(XY[barrier] - XY[barrier].mean(0)) == 2
    ):
        hull = ConvexHull(XY[barrier])
        return Delaunay(hull.points[hull.vertices]).find_simplex(XY) >= 0, "hull"
    return H >= 0, "unbounded"


def zones(bank, level, entry, env):
    raw = np.array(level["tiles"])
    tile = raw & 4095
    names = np.array([bank.tiles[i] for i in tile])
    void = tilemask(
        (tile <= 1)
        | (raw & 4096 != 0)
        | (names == "bld2043")
        | np.isin(names, ["cav4009", "cav4010"])
    ) | (TILE == 10000)
    roof = ((raw >> 16) & 4095)[X // 2 + 100 * (Y // 2)] > 1
    interior = (
        np.full(40000, env in ("empty", "interior/uncertain", "cavern/interior"))
        & ~void
    )
    obs = [o for o in level["objects"] if 0 <= o["hex"] < 40000]
    scroll = vector(o["hex"] for o in obs if o["pid"] == 0x500000C)
    exits = vector(o["hex"] for o in obs if 0x5000010 <= o["pid"] <= 0x5000017)
    doors = vector(o["hex"] for o in obs if o["pid"] >> 24 == 2 and o["sub"] == 0)
    solid = vector(o["hex"] for o in obs if is_solid(o))
    solid |= grow(vector(o["hex"] for o in obs if is_solid(o) and o["flags"] & 2048))
    inside, method = boundary(scroll if scroll.any() else exits, entry)
    water = tilemask(np.isin(names, ["shore08", "shore09", "shore10"]))
    indoorFloor = tilemask(
        np.array(
            [
                s.startswith(("carpet", "encl", "enfl", "tepflr", "cav", "shipflr"))
                for s in names
            ]
        )
    )
    interior |= indoorFloor & ~void
    eligible = inside & ~void & ~exits & ~water

    def component(ok):
        labels, n = nd.label(grid(ok), HEX)
        labs = labels[RC]
        if not n:
            return ok, 0, 0, -1
        seed = H[ok][np.argmin(np.linalg.norm(XY[ok] - XY[entry], axis=1))]
        sizes = np.bincount(labs)[1:]
        return labs == labs[seed], n, sizes.max(), seed

    walk, n, largest, seed = component(eligible & ~solid)
    edge = grow(scroll | exits | ~inside | void, 2) & inside & ~void
    # Secondary reach with a view-width allowance beyond camera stops.
    # It tests the sensitivity to approaching the outer exits, not a replacement for the core.
    iy, ix = (PY - PY.min()) // 12, (PX - PX.min()) // 16
    buf = np.zeros((iy.max() + 1, ix.max() + 1), bool)
    buf[iy[inside], ix[inside]] = True
    apron = nd.maximum_filter(buf, size=(31, 41), mode="constant")[iy, ix]
    extended = component(apron & ~solid & ~void & ~water & ~exits)[0]

    outside = eligible & ~roof & ~interior
    reachable = walk & outside
    # Keep solid subjects at the walkable face. Do not penetrate a belt.
    face = outside & solid & grow(reachable)
    core = (reachable | face) & ~edge
    context = ~void & ~(reachable | face) & ~roof & ~interior
    # Rectangle in native screen coordinates approximated by a screen bin grid.
    iy, ix = (PY - PY.min()) // 12, (PX - PX.min()) // 16
    screen = np.zeros((iy.max() + 1, ix.max() + 1), bool)
    screen[iy[reachable], ix[reachable]] = True
    backdrop = (
        context & nd.maximum_filter(screen, size=(31, 41), mode="constant")[iy, ix]
    )
    masks = dict(
        void=void,
        roof=roof,
        interior=interior,
        scroll=scroll,
        exit=exits,
        inside=inside,
        blocked=solid,
        water=water,
        extended=extended,
        door=doors,
        walk=walk,
        outside=outside,
        reachable=reachable,
        face=face,
        edge=edge,
        core=core,
        backdrop=backdrop,
        margin=context & ~backdrop,
    )
    return masks, dict(
        boundary=method,
        seed=seed,
        components=n,
        largest=largest,
        openDoors=component(eligible & (~solid | doors))[0].sum(),
        edge1=((reachable | face) & ~grow(scroll | exits | ~inside | void)).sum(),
        edge3=((reachable | face) & ~grow(scroll | exits | ~inside | void, 3)).sum(),
    )


def compare(a, b):
    t1, o1, r1 = a
    t2, o2, r2 = b
    usable = ((t1 & 4095) > 1) | ((t2 & 4095) > 1)
    diff = np.count_nonzero((t1 & 4095) != (t2 & 4095))
    kept = (o1 & o2).total()
    return dict(
        active=usable.sum(),
        floorDelta=diff,
        roofDelta=np.count_nonzero((t1 >> 16 & 4095) != (t2 >> 16 & 4095)),
        floorMatch=round(1 - diff / max(1, usable.sum()), 6),
        retained=kept,
        leftOnly=o1.total() - kept,
        rightOnly=o2.total() - kept,
        sharedPins=round(kept / max(1, min(o1.total(), o2.total())), 6),
        rimJaccard=round(len(r1 & r2) / max(1, len(r1 | r2)), 6),
    )


def stamp(o):
    return tuple(
        o[k] for k in ("hex", "pid", "fid", "dir", "frame", "dx", "dy", "flags")
    )


def foundation(level, bank):
    obs = level["objects"]
    return (
        np.array(level["tiles"]),
        Counter(
            stamp(o)
            for o in obs
            if o["pid"] >> 24 in (2, 3)
            and not o["flags"] & 1
            and bank.sprite(o["fid"], o["dir"], o["frame"])[1]["ink"]
        ),
        {o["hex"] for o in obs if o["pid"] == 0x500000C},
    )


def census(dat, sites, out):
    out.mkdir(exist_ok=True, parents=True)
    bank = Bank(dat)
    a = bank.dat
    rows, projects, placements, surfaces, comparisons = [], [], [], [], []
    frames, counts, supports = {}, Counter(), Counter()
    ids, signatures = {}, {}
    maskdir = out / "zones"
    maskdir.mkdir(exist_ok=True)
    index = json.loads((sites.parent / "index.json").read_bytes())
    registered = {item["id"]: item for item in index["sites"]}
    for path in sorted(sites.glob("*.json")):
        doc = json.loads(path.read_bytes())
        ids[path.stem] = (
            {m["elevation"]: m for m in doc["maps"]} if path.stem in registered else {}
        )
        if path.stem in registered:
            assert sorted(registered[path.stem]["levels"]) == sorted(
                m["id"] for m in doc["maps"]
            )
        projects.append(
            dict(
                site=path.stem,
                origin="unbound" if path.stem in registered else "study",
                levels=len(doc["maps"]),
                levelIDs=" ".join(m["id"] for m in doc["maps"]),
                sha256=sha(path),
            )
        )
    bound = json.loads((sites.parent / "bound.json").read_bytes())
    edits = []
    for m in bound["pages"]:
        sw = m.get("survey") or {}
        k = "survey-" + sw.get("source", "").replace("_", "-")
        src = ids.get(k, {}).get(sw.get("level"), {})

        def pins(page):
            return Counter(
                (o.get("proto"), o.get("x"), o.get("y"))
                for o in page.get("objects", [])
            )

        old, new = pins(src), pins(m)
        edits.append(
            dict(
                page=m["id"],
                source=k,
                level=sw.get("level"),
                campaignLevel=m["elevation"],
                paired=int(bool(src)),
                retained=(old & new).total(),
                removed=(old - new).total(),
                added=(new - old).total(),
                floorEdits=len(
                    set(m.get("terrain", {}).items())
                    ^ set(src.get("terrain", {}).items())
                ),
            )
        )
    write(out / "campaign.csv", edits)
    for path in a.maps():
        key = Path(path).stem
        record = Reader(a, path).decode()
        site = safe_id(path)
        for z, l in record["floors"].items():
            ref = f"{key}.{z}"
            signatures[ref] = foundation(l, bank)
            survey = ids.get(site, {}).get(z, {})
            ob = l["objects"]
            objects = {x["id"]: x for x in survey.get("objects", [])}
            terrain = survey.get("terrain", {})
            expected = {
                ",".join(map(str, square(i))): f"sv-f{t & 4095}"
                for i, t in enumerate(l["tiles"])
                if t & 4095 > 1
            }
            mismatches = sum(terrain.get(k) != v for k, v in expected.items())
            nativeEntry = record["entry"]
            ports = [
                e["hex"]
                for e in ob
                if e["pid"] >> 24 == 2
                and e["sub"] in (1, 2, 3, 4)
                and 0 <= e["hex"] < 40000
            ]
            entry = nativeEntry[0] if z == nativeEntry[1] or not ports else ports[0]
            if not 0 <= entry < 40000:
                entry = 20100
            floorCount = Counter(i & 4095 for i in l["tiles"] if i & 4095 > 1)
            env = environment(
                key, z, Counter({bank.tiles[i]: n for i, n in floorCount.items()})
            )
            m, stats = zones(bank, l, entry, env)
            np.savez_compressed(
                maskdir / (ref + ".npz"), **{k: np.packbits(v) for k, v in m.items()}
            )
            coreFloor = Counter(l["tiles"][t] & 4095 for t in TILE[m["core"]])
            for plane, c in [
                ("floor", floorCount),
                (
                    "roof",
                    Counter(i >> 16 & 4095 for i in l["tiles"] if i >> 16 & 4095 > 1),
                ),
            ]:
                for i, n in c.items():
                    name = bank.tiles[i]
                    surfaces.append(
                        dict(
                            ref=ref,
                            plane=plane,
                            id=i,
                            art=name,
                            family=family(name),
                            tiles=n,
                            coreHex=coreFloor[i] if plane == "floor" else "",
                            frmSHA=bank.sprite(4 << 24 | i)[1]["frmSHA"],
                        )
                    )
            same = seen = pidok = 0
            for o in ob:
                h, p, f = o["hex"], o["pid"], o["fid"]
                obj = objects.get("survey-" + str(o["at"]))
                if obj:
                    seen += 1
                    same += int(pin(h) == (obj["x"], obj["y"]))
                    pidok += int(
                        obj["proto"].split("-")[1][1:] == str(f & 4095)
                        and obj["proto"].split("-")[2] == str(p & 0xFFFFFF)
                    )
                if p >> 24 != 2:
                    continue
                idx = p, f, o["dir"], o["frame"]
                info = frames[idx] = bank.describe(*idx)
                counts[idx] += 1
                if not 0 <= h < 40000:
                    continue
                floor = l["tiles"][TILE[h]] & 4095 if TILE[h] < 10000 else 1
                loc = next(
                    (
                        k
                        for k in (
                            "void",
                            "interior",
                            "roof",
                            "core",
                            "edge",
                            "backdrop",
                            "margin",
                        )
                        if m[k][h]
                    ),
                    "other",
                )
                supports[idx + (floor, loc)] += 1
                placements.append(
                    dict(
                        ref=ref,
                        at=o["at"],
                        hex=h,
                        pid=p,
                        fid=f,
                        art=info["art"],
                        role=info["role"],
                        facing=o["dir"],
                        frame=o["frame"],
                        dx=o["dx"],
                        dy=o["dy"],
                        flags=o["flags"],
                        hidden=int(bool(o["flags"] & 1)),
                        physical=(7 if o["flags"] & 2048 else 1) if is_solid(o) else 0,
                        zone=loc,
                        floor=floor,
                        survey=int(bool(obj)),
                    )
                )
            rows.append(
                dict(
                    ref=ref,
                    mapSHA=record["sha"],
                    version=record["version"],
                    codes=" ".join(str(n) for n, _ in a.names.get(key, [])),
                    site=site,
                    level=z,
                    survey=int(bool(survey)),
                    entry=entry,
                    header=" ".join(map(str, nativeEntry)),
                    env=env,
                    headerIndex=record["map"],
                    objects=len(ob),
                    offgrid=sum(not 0 <= o["hex"] < 40000 for o in ob),
                    tiles=floorCount.total(),
                    surveyTiles=len(terrain),
                    floorMismatch=mismatches,
                    extraFloor=len(set(terrain) - set(expected)),
                    linked=seen,
                    samePin=same,
                    sameIDs=pidok,
                    **stats,
                    **{k: v.sum() for k, v in m.items()},
                )
            )
    write(out / "coverage.csv", rows)
    write(out / "sites.csv", projects)
    write(out / "scenery.csv", placements)
    write(out / "frames.csv", [dict(**v, count=counts[k]) for k, v in frames.items()])
    write(
        out / "supports.csv",
        [
            dict(pid=p, fid=f, facing=d, frame=i, floor=t, zone=z, count=n)
            for (p, f, d, i, t, z), n in supports.items()
        ],
    )
    write(out / "floors.csv", surfaces)
    names = set(Path(k).stem for k in a.maps())
    write(
        out / "registry.csv",
        [
            dict(
                key=k,
                inDAT=int(k in names),
                indices=" ".join(str(i) for i, _ in a.names.get(k, [])),
            )
            for k in sorted(names | set(a.names))
        ],
    )
    for x, y in combinations(signatures, 2):
        comparisons.append(
            dict(left=x, right=y, **compare(signatures[x], signatures[y]))
        )
    write(out / "pairs.csv", comparisons)
    parent = {k: k for k in signatures}

    def root(k):
        return k if parent[k] == k else root(parent[k])

    for row in comparisons:
        a1, b1 = row["left"], row["right"]
        if row["active"] and (
            row["floorMatch"] >= 0.98
            and (
                row["rimJaccard"] >= 0.85
                or row["sharedPins"] >= 0.75
                and row["retained"] >= 20
            )
            or row["retained"] >= 8
            and row["sharedPins"] >= 0.30
            or row["floorDelta"] == 0
            and row["active"] >= 1000
        ):
            parent[root(b1)] = root(a1)
    groups = defaultdict(list)
    for key in parent:
        groups[root(key)].append(key)
    write(
        out / "families.csv",
        [
            dict(ref=k, family=min(group), members=len(group))
            for group in groups.values()
            for k in group
        ],
    )


if __name__ == "__main__":
    census(*map(Path, sys.argv[1:]))
