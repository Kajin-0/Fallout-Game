"""Read-only Map.zip inventory and registered cutouts for the local World Mapper."""
import argparse
import hashlib
import json
import time
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent


def digest(stream):
    h = hashlib.sha256()
    while chunk := stream.read(1024 * 1024):
        h.update(chunk)
    return h.hexdigest()


def contact(cards, output, cols, size, title):
    w, h = size
    rows = (len(cards) + cols - 1) // cols
    board = Image.new("RGB", (cols * w + 32, rows * h + 82), "#161d21")
    ink = ImageDraw.Draw(board)
    ink.text((20, 16), title, font=ImageFont.load_default(24), fill="#e6bf7a")
    for i, (file, name) in enumerate(cards):
        x, y = 16 + i % cols * w, 64 + i // cols * h
        ink.rounded_rectangle((x, y, x + w - 6, y + h - 6), 6, fill="#293238")
        with Image.open(file) as src:
            src.thumbnail((w - 24, h - 46), Image.Resampling.LANCZOS)
            im = src.convert("RGBA")
        board.paste(im, (x + (w - 6 - im.width) // 2, y + (h - 36 - im.height) // 2), im)
        ink.text((x + 9, y + h - 30), name, font=ImageFont.load_default(15), fill="#e3e8e8")
    board.save(output, quality=94)


def inventory(archive, output):
    output.mkdir(exist_ok=True, parents=True)
    sheets = output / "sheets"
    sheets.mkdir(exist_ok=True)
    with archive.open("rb") as fp:
        result = {"archiveSHA256": digest(fp), "entries": []}
    cards = []
    with zipfile.ZipFile(archive) as z:
        for member in z.infolist():
            if member.is_dir():
                continue
            file = member.filename
            name = Path(file)
            tag = name.stem.split("_")[0]
            kind = "Reference" if name.parent.name == "Old" else tag
            with z.open(member) as fp:
                row = dict(file=file, kind=kind, bytes=member.file_size, sha256=digest(fp),
                           format=name.suffix.lower()[1:], width=None, height=None, mode=None)
            if name.suffix.lower() in (".jpg", ".jpeg", ".png"):
                # Decode one image at a time. Never unpack the archive into the source tree.
                with z.open(member) as stream, Image.open(stream) as im:
                    row.update(width=im.width, height=im.height, mode=im.mode)
                    im.thumbnail((1700, 1700), Image.Resampling.LANCZOS, reducing_gap=2.0)
                    dest = sheets / (name.stem + ".png")
                    im.save(dest, compress_level=1)
                cards.append((dest, name.name))
            result["entries"].append(row)
            print(file, row["width"], row["height"], flush=True)
    (output / "inventory.json").write_text(json.dumps(result, indent=2) + "\n")
    contact(cards, output / "sources.jpg", 6, (265, 218), "World Mapper   /   source index    /    private reference")


def isolate(cut):
    """Drop disconnected sheet notes while retaining the source edge antialiasing."""
    alpha = cut.getchannel("A")
    w, h = cut.size
    padded = Image.new("L", (w+2, h+2))
    padded.paste(alpha.point(lambda a: 1 if a > 60 else 0), (1, 1))
    unseen = bytearray(padded.tobytes())
    stride = w + 2
    offsets = (-stride-1, -stride, -stride+1, -1, 1, stride-1, stride, stride+1)
    largest = []
    for start, active in enumerate(unseen):
        if not active:
            continue
        component = [start]
        unseen[start] = 0
        for point in component:
            for offset in offsets:
                other = point + offset
                if unseen[other]:
                    unseen[other] = 0
                    component.append(other)
        if len(component) > len(largest):
            largest = component
    for point in largest:
        unseen[point] = 255
    mask = Image.frombytes("L", padded.size, bytes(unseen)).crop((1, 1, w+1, h+1))
    mask = mask.filter(ImageFilter.MaxFilter(3))
    cut.putalpha(Image.composite(alpha, Image.new("L", cut.size), mask))


def extract(sheet, recipe):
    l, t, r, b = recipe["rect"]
    if not (0 <= l < r <= sheet.width and 0 <= t < b <= sheet.height):
        raise ValueError("Off-sheet crop " + recipe["id"])
    cut = sheet.crop((l, t, r, b)).convert("RGBA")
    for rect in recipe.get("clear", []):
        cut.paste((0, 0, 0, 0), rect)
    if recipe.get("isolate"):
        isolate(cut)
    if recipe["layer"] in ("terrain", "roof"):
        # The source labels groups of four. Use just one cell inside the
        # dividers. Its edge vectors are (96,-24) and (64,48) in the world.
        w, h = cut.size
        matte = Image.new("L", (w, h))
        ImageDraw.Draw(matte).polygon([(0, h/3), (.6*w, 0), (w, h*2/3), (.4*w, h)], fill=255)
        cut.putalpha(Image.composite(cut.getchannel("A"), Image.new("L", cut.size), matte))
    if not cut.getbbox() or cut.getextrema()[3] != (0, 255):
        raise ValueError("Invalid alpha " + recipe["id"])
    return cut


def family(piece):
    if "family" in piece:
        return piece["family"]
    if piece["layer"] == "roof":
        return "Roofing"
    if piece["layer"] == "terrain":
        return "Flooring" if "floor" in piece["tags"] else "Tracks"
    if piece["layer"] == "walls":
        return "Yard" if "fence" in piece["tags"] else "Service walls"
    if piece["id"] in ("desk", "curio"):
        return "Quarters"
    if piece["id"] in ("brush", "cactus", "aloes", "thorns", "juniper", "snag", "tree", "weed", "rock", "stones"):
        return "Scrub"
    return "Yard" if piece["id"] in ("street", "lamp", "roadster", "hydrant", "tanker", "bin") else "Workshop"


def guides(z, group, manifest, size, output):
    """Old-sheet crops are optional, editor-only references. Items use a
    different page layout, so never guess a registered position for those."""
    if group["file"].startswith("Map/Items"):
        return
    with z.open(group["reference"]) as stream, Image.open(stream) as guide:
        for piece in group["pieces"]:
            rect = tuple(round(n * guide.size[i % 2] / size[i % 2])
                         for i, n in enumerate(piece["rect"]))
            sample = guide.crop(rect).convert("RGB")
            file = "guides/" + piece["id"] + ".png"
            sample.save(output / file)
            manifest["guides"][piece["id"]] = {"file": file, "rect": rect}


def build(archive, output):
    spec = json.loads((HERE / "kit.json").read_text())
    original = [p["id"] for group in spec for p in group["pieces"]]
    # Preserve the first bank's source indices and palette order. Read each sheet once.
    by_file = {group["file"]: group for group in spec}
    garage = json.loads((HERE / "garage-kit.json").read_text())
    extension = json.loads((HERE / "settlement-kit.json").read_text())
    added = {p["id"] for group in extension for p in group["pieces"]}
    for group in garage + extension:
        existing = by_file.get(group["file"])
        if not existing:
            spec.append(group)
            by_file[group["file"]] = group
        else:
            for field in ("sha256", "reference"):
                if existing[field] != group[field]:
                    raise ValueError("Source conflict " + group["file"])
            existing["pieces"].extend(group["pieces"])
    for folder in ["art", "thumb", "guides"]:
        (output / folder).mkdir(parents=True, exist_ok=True)
    ids, hashes = set(), set()
    manifest = {"id": "turnout", "version": 1, "sources": [], "pieces": [], "guides": {}}
    with zipfile.ZipFile(archive) as z:
        for index, group in enumerate(spec):
            file = group["file"]
            with z.open(file) as stream:
                if digest(stream) != group["sha256"]:
                    raise ValueError(f"Source mismatch: {file}")
            z.getinfo(group["reference"])
            manifest["sources"].append({k: group[k] for k in ("file", "sha256", "reference")})
            with z.open(file) as stream, Image.open(stream) as sheet:
                size = sheet.size
                for piece in group["pieces"]:
                    key = piece["id"]
                    cut = extract(sheet, piece)
                    fingerprint = hashlib.sha256(cut.tobytes()).hexdigest()
                    if key in ids or fingerprint in hashes:
                        raise ValueError("Duplicate " + key)
                    ids.add(key)
                    hashes.add(fingerprint)
                    art, thumb = f"art/{key}.png", f"thumb/{key}.png"
                    cut.save(output / art)
                    record = {k: v for k, v in piece.items() if k != "clear"}
                    record.update(source=index, art=art, thumb=thumb, pixels=cut.size,
                                  rgbaSHA256=fingerprint, grade=piece.get("grade", "B"), approved=False)
                    record.update(family=family(piece), bank="F01" if key in original else "F03" if key in added else "F02")
                    record.setdefault("orientation", piece.get("axis", "uv" if piece["layer"] != "props" else "fixed"))
                    record["review"] = ["local-only"]
                    if key == "cistern":
                        # Keep its old identity and pixels for existing maps.
                        record["legacyIssue"] = "Printed 250 on the source. Existing placements only."
                    if piece.get("isolate") or piece.get("clear"):
                        record["review"].append("edge-cleanup")
                    if piece.get("opening"):
                        record["review"].append("check-jambs")
                    if "wall" in piece["tags"]:
                        record["review"].append("mount-on-wall")
                    if key in added:
                        if piece.get("fineEdges"):
                            record["review"].append("fine-fragments")
                        if piece.get("guideChanged"):
                            record["review"].append("variant-in-old-sheet")
                        if piece.get("bakedShadow"):
                            record["review"].append("no-cast-shadow")
                        if piece["layer"] == "walls":
                            record["review"].append("join-edges")
                        if piece["layer"] in ("walls", "props"):
                            # Ignore faint antialiasing at the gutter. A hard edge
                            # flush with the source box may indicate a clipped cut.
                            band = cut.getchannel("A").point(lambda a: 255 if a > 60 else 0)
                            x, y, r, b = band.getbbox()
                            if min(x, y, cut.width-r, cut.height-b) < 1:
                                raise ValueError("Check source edge " + key)
                    manifest["pieces"].append(record)
                    cut.thumbnail((164, 128), Image.Resampling.LANCZOS)
                    cut.save(output / thumb)
            guides(z, group, manifest, size, output)
            print(file, len(group["pieces"]), flush=True)
    entries = manifest["pieces"]
    entries.sort(key=lambda p: original.index(p["id"]) if p["id"] in original else len(original) + int(p["id"] in added))
    cards = [(output / p["art"], p["label"]) for p in entries]
    collections = output / "collections"
    collections.mkdir(exist_ok=True)
    for label in sorted({p["family"] for p in entries}):
        items = [card for card, p in zip(cards, entries) if p["family"] == label]
        name = label.lower().replace(" ", "-")
        contact(items, collections / (name + ".png"), 6, (182, 166),
                f"{label}   /   {len(items)} pieces")
    (output / "catalog.json").write_text(json.dumps(manifest, indent=2) + "\n")
    contact(cards, output / "contact.png", 8, (181, 152),
            f"Turnout   /   {len(cards)} pieces   /   local field kit")
    print("Distinct IDs and RGBA hashes", len(ids))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["inventory", "build"])
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    started = time.monotonic()
    (inventory if args.action == "inventory" else build)(args.archive, args.output)
    print("Elapsed %.2f s" % (time.monotonic() - started))
