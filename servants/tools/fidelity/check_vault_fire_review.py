"""Check the opt-in Vault plates against the installed R03 reference bake.

Usage: python check_vault_fire_review.py baseline_dir review_dir > review.csv
The two private plate directories contain huntingRifle-{clip}.json and WebPs.
"""
import csv
import sys
from pathlib import Path
import json
import numpy as np
from PIL import Image

FACING = ("NE", "E", "SE", "SW", "W", "NW")
FIXED = ("belt", "bootA", "bootB", "kneeA", "kneeB",
         "muzzle", "butt", "grip", "mount", "support")


def load(folder, clip):
    path = Path(folder) / f"huntingRifle-{clip}.json"
    rows = json.loads(path.read_text())["frames"]
    assert len(rows) == (8 if clip.startswith("Fire") else 5)
    assert all(tuple(c["view"] for c in row) == FACING for row in rows)
    return rows, Image.open(path.with_suffix(".webp")).convert("RGBA")


def clean(cell, page):
    x, y, w, h = cell["rect"]
    a, b = cell["origin"]
    return np.array([-a, -b]), page.crop((x, y, x+w, y+h))


def diff_count(pair):
    lo = np.minimum(*[pos for pos, _ in pair])
    hi = np.maximum(*[pos + im.size for pos, im in pair])
    planes = []
    for pos, im in pair:
        board = Image.new("RGBA", tuple(hi-lo))
        board.paste(im, tuple(pos-lo))
        planes.append(np.asarray(board.convert("RGBa"), dtype=np.int16))
    return np.count_nonzero(np.max(abs(planes[1]-planes[0]), axis=2) > 8)


def compare(original, revised):
    writer = csv.writer(sys.stdout)
    writer.writerow(["clip", "key", "view", "ppm", "clean_changed_px",
                     "fixed_points_max_px", "muzzle_shift_px", "light"])
    for clip in ("Fire", "FireHigh", "Raise", "RaiseHigh"):
        (a, page_a), (b, page_b) = [load(root, clip) for root in (original, revised)]
        for key, row in enumerate(a):
            pulse = clip.startswith("Fire") and key in (0, 2, 4)
            for j, old in enumerate(row):
                new = b[key][j]
                assert old["ppm"] == new["ppm"]
                assert ("light" in old) == ("light" in new) == pulse
                err = {k: np.linalg.norm(np.subtract(old["joints"][k], new["joints"][k]))
                       for k in FIXED}
                assert max(err.values()) < .01, (clip, key, j, err)
                count = diff_count([clean(old, page_a), clean(new, page_b)])
                if clip.startswith("Raise") and key < 2:
                    assert count == 0, (clip, key, j, count)
                else:
                    assert count > 100, (clip, key, j, count)
                writer.writerow([clip, key, FACING[j], old["ppm"], count,
                                 max(err.values()), err["muzzle"], int(pulse)])


if __name__ == "__main__":
    compare(*sys.argv[1:])
