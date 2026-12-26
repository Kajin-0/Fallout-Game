"""Apply checked regional registrations to a local copy of the F03 kit.

Append only. A rerun skips the already imported prefix. The source archive
and project art are never written. Build the prior kit with import_kit.py.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import zipfile
from contextlib import contextmanager
from pathlib import Path
from PIL import Image
from import_kit import HERE, digest, extract, guides


@contextmanager
def source_image(archive, group):
    path = group["file"]
    if path.startswith("Map/"):
        def stream():
            return archive.open(path)
    elif path == "art/brahmin0.webp":
        def stream():
            return (HERE.parent / path).open("rb")
    else:
        raise ValueError("Unknown local source")
    with stream() as src:
        if digest(src) != group["sha256"]:
            raise ValueError("Source changed in " + path)
    with stream() as src, Image.open(src) as im:
        yield im


def extend(folder, archive):
    target = folder / "catalog.json"
    book = json.loads(target.read_bytes())
    recipes = json.loads((HERE / "frontier-kit.json").read_bytes())
    prior = [p for p in book["pieces"] if p["bank"] != "F04"]
    assert len(prior) == 809, "Start with a checked F03 catalog"
    known = {p["id"]: p for p in book["pieces"]}
    pixels = {p["rgbaSHA256"] for p in book["pieces"]}
    before = len(known)
    with zipfile.ZipFile(archive) as z:
        for group in recipes:
            source = {k: v for k, v in group.items() if k != "pieces"}
            if source not in book["sources"]:
                book["sources"].append(source)
            slot = book["sources"].index(source)
            fresh = []
            for p in group["pieces"]:
                key = p["id"]
                if key in known:
                    old = known[key]
                    if old["bank"] != "F04" or old["source"] != slot or any(
                            old[k] != v for k, v in p.items() if k != "clear"):
                        raise ValueError("Conflicting registered piece " + key)
                else:
                    fresh.append(p)
            if not fresh:
                continue
            with source_image(z, group) as sheet:
                for p in fresh:
                    key = p["id"]
                    im = extract(sheet, p)
                    h = hashlib.sha256(im.tobytes()).hexdigest()
                    if h in pixels or key in known:
                        raise ValueError("Duplicate art or ID at " + key)
                    pixels.add(h)
                    item = {k: v for k, v in p.items() if k != "clear"}
                    item.update(source=slot, bank="F04", art="art/" + key + ".png", thumb="thumb/" + key + ".png",
                                rgbaSHA256=h, pixels=list(im.size), approved=False)
                    item.setdefault("grade", "B")
                    item.setdefault("review", ["local-only"])
                    im.save(folder / item["art"])
                    im.thumbnail((164, 128), Image.Resampling.LANCZOS)
                    im.save(folder / item["thumb"])
                    book["pieces"].append(item)
                    known[key] = item
                size = sheet.size
            if group.get("reference") in z.namelist():
                guides(z, {**group, "pieces": fresh}, book, size, folder)
    if len(known) != before:
        tmp = target.with_suffix(".pending")
        tmp.write_text(json.dumps(book, separators=(",", ":"), ensure_ascii=False))
        tmp.replace(target)
    print(len(known) - before, "registrations added,", len(known), "total")


if __name__ == "__main__":
    cmd = argparse.ArgumentParser(description=__doc__)
    cmd.add_argument("kit", type=Path)
    cmd.add_argument("archive", type=Path)
    args = cmd.parse_args()
    extend(args.kit, args.archive)
