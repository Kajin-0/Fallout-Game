"""Verify the fixed-control right sleeve review against the P05.11 plates."""

import csv
import sys
from pathlib import Path

from check_vault_fire_review import FACING, clean, diff_count, load


def verify(before, after, output):
    roots = Path(before), Path(after)
    for name in ("poses.npz", "takes.json"):
        a, b = [(p / "controls" / "Vault" / name).read_bytes() for p in roots]
        if not a or a != b:
            raise ValueError(f"Controls changed in {name}")

    table = csv.writer(output)
    table.writerow(("clip", "key", "view", "scale", "fixedPoints", "cleanPixels", "light"))
    for clip in ("Raise", "Fire", "RaiseHigh", "FireHigh"):
        (old, a), (new, b) = [load(p, clip) for p in roots]
        fire = clip.startswith("Fire")
        if len(old) != (8 if fire else 5):
            raise ValueError(f"Unexpected key count in {clip}")
        for i, pair in enumerate(zip(old, new, strict=True)):
            pulse = fire and i in (0, 2, 4)
            changed = 0
            for view, x, y in zip(FACING, *pair, strict=True):
                where = clip, i, view
                if not (
                    x["view"] == y["view"] == view
                    and x["ppm"] == y["ppm"]
                    and x["joints"] == y["joints"]
                    and "muzzle" in y["joints"]
                    and ("light" in x) == ("light" in y) == pulse
                ):
                    raise ValueError(f"Registration changed at {where}")
                if pulse and x["light"]["ppm"] != y["light"]["ppm"]:
                    raise ValueError(f"Light scale changed at {where}")
                p, q = clean(x, a), clean(y, b)
                count = diff_count([p, q])
                if not fire and not i and (
                    tuple(p[0]) != tuple(q[0]) or p[1].size != q[1].size
                    or p[1].tobytes() != q[1].tobytes()
                ):
                    raise ValueError(f"Carry changed at {where}")
                changed += count
                table.writerow((*where, x["ppm"], len(y["joints"]), count, int(pulse)))
            if (fire or i) and not changed:
                raise ValueError(f"No visible correction in {clip} key {i}")


if __name__ == "__main__":
    verify(*sys.argv[1:], sys.stdout)
