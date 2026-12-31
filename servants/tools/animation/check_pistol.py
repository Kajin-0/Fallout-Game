"""Run in the registered baker environment with PISTOL_MODEL and optional control banks."""

from copy import deepcopy
from pathlib import Path
import sys

import numpy as np

from props import model
from r14.profiles14 import design as legacy_profile
from shared_pistol import FAMILIES, clearance, emitter, presentation, selected
from tracks import load_takes


def check(directories):
    surface = model("pistol")
    center, axis = emitter(selected())
    for family in FAMILIES:
        try:
            legacy_profile(None, family, None, None, None, None)
        except ValueError:
            pass
        else:
            raise AssertionError(f"Unexpected R14 fallback for {family}")
        for bank in ("Vault", "Leather", "Jacket", "Combat", "Metal", "T51b", "Peasant"):
            assert model(family, bank) is surface
    assert not any(buf.flags.writeable for buf in surface)
    np.testing.assert_allclose(np.max(surface[0] @ axis), center @ axis, atol=1e-6)
    samples = 0
    for folder in directories:
        for key, take in load_takes(Path(folder)).items():
            if not key.startswith("pistol/"):
                continue
            for i, (_, row) in enumerate(take):
                before = deepcopy(row)
                fitted = clearance(Path(folder).name, key, i, row)
                out = presentation(key, fitted)
                assert row == before
                assert presentation("smg10/Fire", row) is row
                if row.get("prop") is None or "muzzle" not in row["points"]:
                    assert out is fitted
                    continue
                x = np.array(fitted["prop"])
                np.testing.assert_array_equal(x[:3], before["prop"][:3])
                if key == "pistol/Fire":
                    assert fitted is row
                before["prop"] = fitted["prop"]
                rot = x[3:].reshape(3, 3)
                np.testing.assert_allclose(rot.T @ rot, np.eye(3), atol=1e-5)
                expected = x[:3] + rot @ center
                np.testing.assert_allclose(out["points"]["muzzle"], expected, atol=1e-7)
                before["points"]["muzzle"] = expected.tolist()
                assert out == before
                samples += 1
    if directories and not samples:
        raise ValueError("No registered sidearm placements")
    return samples


if __name__ == "__main__":
    print("Checked sidearm markers", check(sys.argv[1:]))
