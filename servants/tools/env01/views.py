"""Static study plates. All art uses the native source grid or a reduction."""

import re
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

import native as n
from study import dist, quant, ratio, read, zones

PICKS = {
    "argarden": 19914,
    "arvillag": 19102,
    "desert1": 25089,
    "mountn1": 17889,
    "gecksetl": 26891,
    "vctyctyd": 20307,
    "modgard": 16500,
    "city1": 18890,
    "coast1": -1,
    "desert8": 19519,
    "gstfarm": 19503,
}
PAIRS = [("desert1", "desert5"), ("desert3", "desert4"), ("desert8", "desert9")]


def palette(bank, ce):
    pal = bytearray(bank.palette)
    for base, label in [
        (229, "slime"),
        (233, "monitors"),
        (238, "fire_slow"),
        (243, "fire_fast"),
        (248, "shoreline"),
    ]:
        raw = re.search(label + r"\[\d+\] = \{([^}]+)", (ce / "cycle.cc").read_text())[
            1
        ]
        chunk = bytes(round((int(x) >> 2) * 255 / 63) for x in re.findall(r"\d+", raw))
        pal[base * 3 : base * 3 + len(chunk)] = chunk
    bank.palette = bytes(pal)


def scene(bank, k):
    level = n.Reader(bank.dat, "maps/" + k + ".map").decode()["floors"][0]
    sprites = []
    for o in level["objects"]:
        h = o["hex"]
        if o["flags"] & 1 or o["pid"] >> 24 not in (2, 3) or h < 0:
            continue
        im, info = bank.sprite(o["fid"], o["dir"], o["frame"])
        if not info["ink"]:
            continue
        x = int(n.PX[h]) + o["dx"] + info["ox"] - im.width // 2
        y = int(n.PY[h]) + o["dy"] + info["oy"] - im.height + 1
        sprites.append((x, y, im, o, info))
    sprites.sort(
        key=lambda p: (not p[3]["flags"] & 8, n.PY[p[3]["hex"]], n.PX[p[3]["hex"]])
    )
    return np.array(level["tiles"]), sprites


def render(bank, l, x, y, w=640, h=380):
    raw, obs = l
    im = Image.new("RGB", (w, h), "#141514")
    on = (n.TX >= x - 80) & (n.TX < x + w) & (n.TY >= y - 36) & (n.TY < y + h)
    for i in np.flatnonzero(on):
        if raw[i] & 4096 or raw[i] & 4095 <= 1:
            continue
        spr, _ = bank.sprite(4 << 24 | int(raw[i] & 4095))
        im.paste(spr, (int(n.TX[i] - x), int(n.TY[i] - y)), spr)
    for a, b, spr, _, _ in obs:
        if a < x + w and b < y + h and a + spr.width > x and b + spr.height > y:
            im.paste(spr, (a - x, b - y), spr)
    return im


def annotated(im, m, x, y, obs, route):
    overlay = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(overlay)
    for i in n.H[
        (n.PX >= x - 16) & (n.PX < x + 656) & (n.PY >= y - 8) & (n.PY < y + 388)
    ]:
        u, v = int(n.PX[i] - x), int(n.PY[i] - y)
        if m["core"][i] and m["walk"][i]:
            d.ellipse((u - 1, v - 1, u + 1, v + 1), fill="#98f7e0b0")
        if m["blocked"][i]:
            d.line((u - 3, v - 3, u + 3, v + 3), fill="#ff8378dd", width=2)
            d.line((u - 3, v + 3, u + 3, v - 3), fill="#ff8378dd", width=2)
        if m["roof"][i]:
            d.rectangle((u - 2, v - 2, u + 2, v + 2), fill="#caa0ffcc")
        if m["scroll"][i]:
            d.rectangle((u - 4, v - 3, u + 4, v + 3), fill="#ffd557ee")
        if i in route:
            d.ellipse((u - 4, v - 4, u + 4, v + 4), fill="#f7fbff")
    for _, _, _, o, info in obs:
        i = o["hex"]
        if n.role(info["art"], "", o["sub"]) not in n.NATURE:
            continue
        u, v = int(n.PX[i] - x), int(n.PY[i] - y)
        d.ellipse(
            (u - 7, v - 5, u + 7, v + 5),
            outline="#7fffff" if m["core"][i] else "#ffb650",
            width=2,
        )
    return Image.alpha_composite(im.convert("RGBA"), overlay).convert("RGB")


def visibility(key, obs, m):
    # For each foot row keep later nonflat ink as a foreground union.
    stand = n.H[m["core"] & m["walk"]]
    x0, y0 = n.PX[stand].min() - 320, n.PY[stand].min() - 190
    size = (int(n.PX[stand].max() + 320 - x0), int(n.PY[stand].max() + 190 - y0))
    image = Image.new("L", size)

    def stamp(p):
        a, b, spr, o, _ = p
        image.paste(
            255,
            (
                int(a - x0),
                int(b - y0),
                int(a - x0 + spr.width),
                int(b - y0 + spr.height),
            ),
            spr.getchannel(3),
        )

    pending = [p for p in obs if not p[3]["flags"] & 8]
    overlap = []
    for y in np.unique(n.PY[stand])[::-1]:
        while pending and n.PY[pending[-1][3]["hex"]] > y:
            stamp(pending.pop())
        for h in stand[n.PY[stand] == y]:
            i, j = int(n.PX[h] - x0), int(y - y0)
            patch = image.crop((i - 7, j - 55, i + 7, j + 1))
            overlap.append(
                dict(ref=key, hex=h, covered=ratio(784 - patch.histogram()[0], 784))
            )
    for p in pending:
        stamp(p)
    for p in obs:
        if p[3]["flags"] & 8:
            stamp(p)
    seed = int(n.digest(key.encode())[:8], 16)
    rng = np.random.default_rng(seed)
    windows = []
    for h in rng.choice(stand, min(32, len(stand)), replace=False):
        i, j = int(n.PX[h] - x0), int(n.PY[h] - y0)
        sub = image.crop((i - 320, j - 190, i + 320, j + 190))
        inside = (
            m["core"] & (np.abs(n.PX - n.PX[h]) < 320) & (np.abs(n.PY - n.PY[h]) < 190)
        )
        windows.append(
            dict(
                ref=key,
                hex=h,
                seed=seed,
                viewInk=ratio(640 * 380 - sub.histogram()[0], 640 * 380),
                core=inside.sum(),
                blocked=ratio((inside & m["blocked"]).sum(), inside.sum()),
            )
        )
    return overlap, windows


def repeats(bank, dest, data):
    evidence = []
    for a, b in PAIRS:
        left = scene(bank, a)
        right = scene(bank, b)
        old = n.Counter(n.stamp(p[3]) for p in left[1])
        new = n.Counter(n.stamp(p[3]) for p in right[1])
        kept = old & new
        added = new - old
        mid = np.median(
            [[n.PX[s[0]], n.PY[s[0]]] for s in added.elements()], axis=0
        ).astype(int)
        x, y = mid - [320, 190]
        before = render(bank, left, x, y)
        after = render(bank, right, x, y)
        overlay = after.copy()
        pen = ImageDraw.Draw(overlay)
        for group, items, color in [
            ("retained", kept, "#79fcde"),
            ("added", added, "#ffbd41"),
            ("removed", old - new, "#ff6777"),
        ]:
            for s in items.elements():
                h = s[0]
                u, v = n.PX[h] - x, n.PY[h] - y
                pen.ellipse((u - 5, v - 4, u + 5, v + 4), outline=color, width=2)
                evidence.append(
                    dict(
                        left=a,
                        right=b,
                        x=x,
                        y=y,
                        group=group,
                        hex=h,
                        pid=s[1],
                        fid=s[2],
                        facing=s[3],
                        frame=s[4],
                        dx=s[5],
                        dy=s[6],
                        flags=s[7],
                    )
                )
        for name, img in [
            ("before", before),
            ("after", after),
            ("difference", overlay),
        ]:
            img.save(dest / (a + "-" + b + "-" + name + ".png"))
    n.write(data / "overlays.csv", evidence)


def make(dat, ce, root):
    bank = n.Bank(dat)
    palette(bank, ce)
    data = root / "data"
    dest = root / "views"
    dest.mkdir(exist_ok=True)
    routes = defaultdict(set)
    for r in read(data / "routes.csv"):
        routes[r["ref"]].add(int(r["hex"]))
    fields, occlusion, overall, views, joints = [], [], [], [], []
    for row in read(data / "panel.csv"):
        if row["split"] == "inventory":
            continue
        key = row["ref"]
        k = key[:-2]
        l = scene(bank, k)
        m = zones(data, key)
        o, w = visibility(key, l[1], m)
        fields += w
        occlusion += o
        vals = np.array([p["covered"] for p in o])
        overall.append(
            dict(
                ref=key,
                stand=len(o),
                windows=len(w),
                ink50=quant([p["viewInk"] for p in w]),
                ink90=quant([p["viewInk"] for p in w], 0.9),
                blocked50=quant([p["blocked"] for p in w]),
                meanCover=round(vals.mean(), 6),
                cover90=quant(vals, 0.9),
                half=ratio((vals >= 0.5).sum(), len(vals)),
            )
        )
        cliff = [p for p in l[1] if p[4]["art"].startswith("mount")]
        for x, y, s, obj, info in cliff:
            joints.append(
                dict(
                    ref=key,
                    art=info["art"],
                    hex=obj["hex"],
                    x=x,
                    y=y,
                    w=s.width,
                    h=s.height,
                    localX=x - min(p[0] for p in cliff),
                    localY=y - min(p[1] for p in cliff),
                    role="rock face or mouth",
                    solid=int(n.is_solid(obj)),
                )
            )
        if k not in PICKS:
            continue
        h = PICKS[k]
        if h < 0:
            ids = n.H[m["core"] & m["walk"]]
            h = ids[
                np.argmin(
                    abs(dist(ids, n.H[m["water"]]) - 3)
                    + np.linalg.norm(n.XY[ids] - n.XY[ids].mean(0), axis=1) * 0.06
                )
            ]
        x, y = int(n.PX[h] - 320), int(n.PY[h] - 190)
        im = render(bank, l, x, y)
        im.save(dest / (k + ".png"))
        annotated(im, m, x, y, l[1], routes[key]).save(dest / (k + "-marks.png"))
        views.append(
            dict(ref=key, h=h, x=x, y=y, core=int(m["core"][h]), walk=int(m["walk"][h]))
        )
    for name, rows in [
        ("casts", occlusion),
        ("windows", fields),
        ("visibility", overall),
        ("views", views),
        ("cliffs", joints),
    ]:
        n.write(data / (name + ".csv"), rows)
    repeats(bank, dest, data)


if __name__ == "__main__":
    make(*map(Path, sys.argv[1:]))
