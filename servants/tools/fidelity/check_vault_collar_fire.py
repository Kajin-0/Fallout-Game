"""Verify P05.11 versus an untouched private P05.10 bake.

Run with the two candidate roots (each includes controls/Vault). A visual
comparison is still necessary for the neck silhouette and obscured seams.
"""

import csv
import sys
from pathlib import Path

from check_vault_fire_review import FACING, clean, diff_count, load


def require(test, where):
    if not test:
        raise ValueError(f"Unexpected plate or control data at {where}")


def verify(before, after):
    roots = (Path(before), Path(after))
    for file in ("poses.npz", "takes.json"):
        old, new = [(root / "controls" / "Vault" / file).read_bytes() for root in roots]
        require(old and old == new, file)
    records = csv.writer(sys.stdout)
    records.writerow(
        [
            "clip",
            "key",
            "view",
            "ppm",
            "points",
            "max_shift_px",
            "clean_changed_px",
            "light",
        ]
    )
    for clip in ("Raise", "RaiseHigh", "Fire", "FireHigh"):
        (a, old), (b, new) = [load(root, clip) for root in roots]
        require(len(a) == len(b) == (8 if clip.startswith("Fire") else 5), clip)
        for i, rows in enumerate(zip(a, b, strict=True)):
            pulse = clip.startswith("Fire") and i in (0, 2, 4)
            carry = clip.startswith("Raise") and i == 0
            for d, prev, rev in zip(FACING, *rows, strict=True):
                where = (clip, i, d)
                require(prev["view"] == rev["view"] == d, where)
                require(prev["ppm"] == rev["ppm"], where)
                require(
                    prev["joints"] == rev["joints"] and "muzzle" in rev["joints"], where
                )
                require(("light" in rev) == ("light" in prev) == pulse, where)
                if pulse:
                    require(prev["light"]["ppm"] == rev["light"]["ppm"], where)
                changed = diff_count([clean(prev, old), clean(rev, new)])
                require((changed == 0) if carry else (changed > 100), where)
                records.writerow(
                    [*where, rev["ppm"], len(rev["joints"]), 0, changed, int(pulse)]
                )


if __name__ == "__main__":
    verify(*sys.argv[1:])
