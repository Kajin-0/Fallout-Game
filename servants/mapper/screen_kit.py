"""Measure local registrations. Output is a private review list, never an art approval.

Run after check_kit.py with Python, NumPy and Pillow. An optional supplied
archive is read one member at a time. The measurements cannot authenticate
a label, reconstruct a missing pixel or infer the purpose of a wall.
"""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageOps


def sources(archive, book):
    with ZipFile(archive) as z:
        print("Archive", len([n for n in z.namelist() if not n.endswith('/')]), "files")
        seen = set()
        for item in book["sources"]:
            name = item["file"]
            if not name.startswith("Map/"):
                print("Separate registered asset", name)
                continue
            with z.open(name) as stream:
                digest = sha256()
                for chunk in iter(lambda: stream.read(1 << 20), b""):
                    digest.update(chunk)
                if digest.hexdigest() != item["sha256"]:
                    raise ValueError(name + " source digest changed")
            if item.get("reference") and item["reference"] not in z.namelist():
                raise ValueError("Missing original " + name)
            seen.add(name)
        print("Source hashes", len(seen))


def view(im, size):
    return np.asarray(im.resize((size, size), Image.Resampling.BOX), dtype=np.float32) / 255


def foot_error(image, p):
    """Median error against authored floor joint, omitting transparent columns.

    A jamb, rubble pile or a raised/capped section may deviate deliberately.
    Check high values against the registration, then check in a wall run.
    """
    edge = view(image.getchannel("A"), 112) > .52
    x = np.nonzero(edge.any(axis=0))[0]
    if not x.size:
        return None
    y = (112 - np.argmax(edge[::-1, x], axis=0)) / 112
    left, right = p.get("overhang", [0, 0])
    dx = p["width"] + left + right
    u = (x + .5) / 112 * dx - left - .5 * p["width"]
    projected = u * (-.25 if p["axis"] == "u" else .75)
    observed = (y - p["pivot"][1]) * p["height"]
    return round(float(np.median(np.abs(observed - projected))), 2)


def screen(kit, book):
    rows, vectors = [], []
    hashes = {}
    for p in book["pieces"]:
        name = p["id"]
        with Image.open(kit / p["art"]) as im:
            image = im.convert("RGBA")
        a = image.getchannel("A")
        # Invisible RGB is irrelevant to duplicate detection.
        black = Image.new("RGB", image.size)
        black.paste(image, mask=a)
        bitmap = sha256(str(image.size).encode() + black.tobytes() + a.tobytes()).hexdigest()
        sample = np.dstack([view(black, 16), view(a, 16)])
        vectors.append(sample.flatten())
        issues = []
        if bitmap in hashes:
            issues.append("equal-visible")
        hashes[bitmap] = name
        w, h = image.size
        wi = p["width"] + sum(p.get("overhang", []))
        hi = 72 if p["layer"] == "roof" else p.get("height", h * wi / w)
        aspect = (wi / hi) / (w / h)
        if abs(np.log(aspect)) > np.log(1.21):
            issues.append("fit-aspect")
        if wi / w > 1.20:
            issues.append("magnified")
        if p.get("foot") and p["foot"][0]*2 > 1.45 * wi:
            issues.append("wide-foot")
        err = foot_error(image, p) if p["layer"] == "walls" else None
        if err is not None and err > 8:
            issues.append("floor-line")
        guide = book["guides"].get(name)
        similarity, occupancy = "", ""
        if guide:
            # The guides are JPG crops on black. White labels and nearby
            # unrelated items both reduce agreement, so report for review.
            with Image.open(kit / guide["file"]) as im:
                old = view(ImageOps.grayscale(im), 44)
            remaster = view(black.convert("L"), 44)
            occupancy = (old > .092) & (remaster > .092)
            area = (old > .092) | (remaster > .092)
            occupancy = round(float(occupancy.sum() / max(1, area.sum())), 4)
            similarity = round(float((old*remaster).sum() /
                              max(1.e-8, np.linalg.norm(old)*np.linalg.norm(remaster))), 4)
            if similarity < .87 or occupancy < .65:
                issues.append("compare-original")
        else:
            issues.append("no-pair")
        rows.append(dict(id=name, layer=p["layer"], family=p["family"], grade=p["grade"],
                         active=not p.get("legacyIssue"), legacy=p.get("legacyIssue",""),
                         source=book["sources"][p["source"]]["file"], artWidth=w, artHeight=h,
                         gameWidth=wi, gameHeight=round(hi, 2), aspectFactor=round(aspect, 3),
                         jointError=err, guideCosine=similarity, maskIoU=occupancy,
                         review=" ".join(p["review"]), flags=issues))

    v = np.array(vectors, dtype=np.float64)
    # Compare the entire registered population, including the retired record.
    n = (v*v).mean(axis=1)
    dist = np.sqrt(np.maximum(0, n[:, None] + n - 2 * (v @ v.T) / v.shape[1]))
    np.fill_diagonal(dist, np.inf)
    for i, row in enumerate(rows):
        j = dist[i].argmin()
        row["nearest"] = rows[j]["id"]
        row["rms"] = round(float(dist[i,j]), 5)
        if dist[i,j] < .019:
            row["flags"].append("similar")
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kit", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--archive", type=Path)
    args = parser.parse_args()
    book = json.loads((args.kit / "catalog.json").read_bytes())
    if args.archive:
        sources(args.archive, book)
    rows = screen(args.kit, book)
    print(len(rows), "registered", sum(r["active"] for r in rows), "candidates")
    for flag in sorted(set(f for r in rows for f in r["flags"])):
        print(flag, sum(flag in r["flags"] and r["active"] for r in rows))
    with args.output.open("x", encoding="utf-8", newline="") as dest:
        writer = csv.DictWriter(dest, fieldnames=list(rows[0]))
        writer.writeheader()
        for row in rows:
            writer.writerow({**row, "flags":" ".join(row["flags"])})


if __name__ == "__main__":
    main()
