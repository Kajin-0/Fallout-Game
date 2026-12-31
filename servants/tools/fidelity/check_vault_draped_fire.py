"""Compare opt-in P05.9 and P05.10 Vault plate folders and their light keys.

Usage: python check_vault_draped_fire.py old_plates new_plates > results.csv
No installed path is used. Each plate includes the bake's light layer.
"""

import csv
import sys

import numpy as np
from check_vault_fire_review import FACING, clean, diff_count, load
from check_vault_level_fire import reconstruct
from vault_draped_fire import HIGH, STD

FIXED = ("belt", "kneeA", "kneeB", "bootA", "bootB")


def axis_check(row, edited, hold, high=False):
    # R03's butt socket is the rear point on the bore line, above the pad.
    axis = reconstruct(row, "butt")
    pitch = np.degrees(np.arctan2(axis[2], np.linalg.norm(axis[:2])))
    if edited and hold:
        yaw = np.degrees(np.arctan2(-axis[0], axis[1]))
        expected = (HIGH if high else STD)[4][5]
        assert abs(pitch) < 0.01 and abs(yaw - expected) < 0.01, (
            "off target",
            axis,
        )
    return np.linalg.norm(axis), pitch


def compare(original, revised):
    heights = {}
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
            "before_pitch_deg",
            "after_pitch_deg",
            "dx_mm",
            "dy_mm",
            "dz_mm",
        ]
    )
    for clip in ("Raise", "RaiseHigh", "Fire", "FireHigh"):
        (a, page_a), (b, page_b) = [load(root, clip) for root in (original, revised)]
        for key, row in enumerate(a):
            shot = clip.startswith("Fire") and key in (0, 2, 4)
            carry = clip.startswith("Raise") and key == 0
            hold = shot or (clip.startswith("Raise") and key == 4)
            a_length, a_pitch = axis_check(row, False, hold)
            b_length, b_pitch = axis_check(b[key], True, hold, clip.endswith("High"))
            assert abs(a_length - b_length) < 0.0002
            if hold:
                heights[clip, key] = reconstruct(b[key], "belt")[2]
                if clip.endswith("High"):
                    assert heights[clip, key] > heights[clip[:-4], key]
            # Also constrain the world placement, including depth. This
            # uses a ground anchor unchanged between the two bakes.
            before = reconstruct(row, "bootA")
            after = reconstruct(b[key], "bootA")
            for j, old in enumerate(row):
                new = b[key][j]
                assert old["ppm"] == new["ppm"]
                assert ("light" in old) == ("light" in new) == shot

                def change(mark, new=new, old=old):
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
                        round(a_pitch, 2),
                        round(b_pitch, 2),
                        *np.round(1000 * (after - before), 2),
                    ]
                )


if __name__ == "__main__":
    compare(*sys.argv[1:])
