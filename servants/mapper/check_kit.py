"""Verify local source registrations and decoded pixels. Compare to the prior F01 or F02 kit if provided."""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent


def check(folder, previous):
    catalog = json.loads((folder / "catalog.json").read_text())
    pieces = catalog["pieces"]
    records = {p["id"]: p for p in pieces}
    assert len(records) == len(pieces) == len({p["rgbaSHA256"] for p in pieces})
    seen = set()
    recipes = ["kit.json", "garage-kit.json", "settlement-kit.json"]
    if any(p["bank"] == "F04" for p in pieces):
        recipes.append("frontier-kit.json")
    for recipe in recipes:
        for group in json.loads((HERE / recipe).read_text()):
            for piece in group["pieces"]:
                name = piece["id"]
                p = records[name]
                assert name not in seen
                seen.add(name)
                assert all(p[k] == v for k, v in piece.items() if k != "clear"), name
                assert catalog["sources"][p["source"]] == {k: v for k, v in group.items() if k != "pieces"}
                assert p["family"] and p["orientation"] and p["grade"] and p["review"]
                assert all(0 <= f <= 1 for f in p["pivot"]) and len(p["foot"]) in (0, 2)
                assert all(r > 0 for r in p["foot"])
                if p["bank"] in ("F03", "F04"):
                    assert p["material"] and p["tags"]
                    if p.get("views"):
                        assert name in p["views"] and all(records[v].get("views") == p["views"]
                                                         for v in p["views"]), name
                with Image.open(folder / p["art"]) as image:
                    assert list(image.size) == p["pixels"] and image.mode == "RGBA"
                    assert hashlib.sha256(image.tobytes()).hexdigest() == p["rgbaSHA256"], name
                    alpha = image.getchannel("A")
                    assert alpha.getextrema() == (0, 255)
                    if p["layer"] in ("terrain", "roof"):
                        assert .52 < sum(alpha.histogram()[60:]) / (image.width*image.height) < .55, name
                    if "opening" in p:
                        # Compare the declared clear interval to actual mid-height jambs.
                        left, right = p["opening"]
                        assert 0 < left < right < 1
                        for i in range(2, 19):
                            x = round(image.width * (left + (right-left)*i/20))
                            assert alpha.getpixel((x, round(image.height*.59))) < 64, name
                with Image.open(folder / p["thumb"]) as thumb:
                    thumb.load()
                    assert 0 < thumb.width <= 164 and 0 < thumb.height <= 128
    assert seen == set(records)
    for key, crop in catalog["guides"].items():
        assert key in seen
        with Image.open(folder / crop["file"]) as sample:
            x, y, r, b = crop["rect"]
            assert sample.size == (r-x, b-y)
            sample.load()
    print("PASS", len(catalog["guides"]), "editor-only old-sheet reference crops")
    if previous:
        old = json.loads((previous / "catalog.json").read_text())
        assert len(old["pieces"]) in (65, 238, 809)
        assert catalog["sources"][:len(old["sources"])] == old["sources"]
        for before, after in zip(old["pieces"], pieces):
            assert all(after[k] == v for k, v in before.items()), before["id"]
            for key in ("art", "thumb"):
                assert (folder / after[key]).read_bytes() == (previous / before[key]).read_bytes(), before["id"]
        print("PASS", len(old["pieces"]), "prior record subsets, source indexes, art and thumbnails")
    print("PASS", len(pieces), "unique IDs, art, metadata, masks and decoded thumbnails")
    excluded = {p["id"] for p in pieces if p.get("legacyIssue")}
    from repair_tank import before, after
    tank = records['cistern']
    if tank['rgbaSHA256'] == before:
        assert excluded == {'cistern'}
    else:
        assert not excluded and tank['rgbaSHA256'] == after and 'native-base-repair' in tank['review']
    print("PASS", len(pieces)-len(excluded), "screened candidates after legacy exclusions", sorted(excluded))
    for key in ("layer", "family", "bank"):
        print(key, dict(Counter(p[key] for p in pieces)))


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("kit", type=Path)
    args.add_argument("previous", type=Path, nargs="?")
    options = args.parse_args()
    check(options.kit, options.previous)
