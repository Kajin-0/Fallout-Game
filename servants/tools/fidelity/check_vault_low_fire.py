"""Compare opt-in P05.7 and P05.8 Vault plate folders and their shot clocks.

Usage: python check_vault_low_fire.py old_plates new_plates > results.csv
No installed path is used. Each plate includes the bake's light layer.
"""

import csv
import sys
import numpy as np
from check_vault_fire_review import clean, diff_count, load, FACING

FIXED = ("belt", "kneeA", "kneeB", "bootA", "bootB")


def compare(original, revised):
    wr = csv.writer(sys.stdout)
    wr.writerow(
        [
            "clip",
            "key",
            "view",
            "ppm",
            "clean_changed_px",
            "fixed_points_max_px",
            "muzzle_shift_px",
            "muzzle_up_native_px",
            "light",
            "light_changed_px",
        ]
    )
    for clip in ("Raise", "RaiseHigh", "Fire", "FireHigh"):
        (a, page_a), (b, page_b) = [load(root, clip) for root in (original, revised)]
        for key, row in enumerate(a):
            shot = clip.startswith("Fire") and key in (0, 2, 4)
            carry = clip.startswith("Raise") and key == 0
            for j, old in enumerate(row):
                new = b[key][j]
                assert old["ppm"] == new["ppm"]
                assert ("light" in old) == ("light" in new) == shot

                def change(mark):
                    return np.subtract(new["joints"][mark], old["joints"][mark])

                err = max(np.linalg.norm(change(tag)) for tag in FIXED)
                assert err < 0.01
                count = diff_count([clean(old, page_a), clean(new, page_b)])
                delta = change("muzzle")
                shift = np.linalg.norm(delta)
                if carry:
                    assert count == 0 and shift == 0
                else:
                    assert count > 100 and shift > 0
                light = 0
                if shot:
                    light = diff_count(
                        [clean(old["light"], page_a), clean(new["light"], page_b)]
                    )
                    assert light > 100
                    if clip == "FireHigh":
                        assert delta[1] > 0
                wr.writerow(
                    [
                        clip,
                        key,
                        FACING[j],
                        old["ppm"],
                        count,
                        err,
                        round(shift, 3),
                        round(-delta[1] * 64 / (1.72 * old["ppm"]), 3),
                        int(shot),
                        light,
                    ]
                )


if __name__ == "__main__":
    compare(*sys.argv[1:])
