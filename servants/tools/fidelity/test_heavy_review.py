"""Synthetic fixtures for the opt-in heavy review path."""

import unittest
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

import numpy as np

from heavy_review import ReviewHeavy


class CandidateTests(unittest.TestCase):
    def setUp(self):
        space = TemporaryDirectory()
        self.addCleanup(space.cleanup)
        self.path = Path(space.name) / "fixture.npz"
        self.data = {
            "v": np.array([[-1, 1, 0], [0, 1, 1], [1, 1, 0], [0, 1, -1]], float),
            "t": np.array([[0, 1, 2], [2, 3, 0]], np.int32),
            "c": np.zeros((2, 4), np.uint8),
            "muzzle": np.array([0.0, 1.0, 0.0]),
        }

    def load(self, **changes):
        np.savez(self.path, **(self.data | changes))
        return ReviewHeavy(self.path, sha256(self.path.read_bytes()).hexdigest())

    def test_reject_unverified_or_invalid_input(self):
        self.load()
        with self.assertRaises(ValueError):
            ReviewHeavy(self.path, "0" * 64)
        for changes in [
            {"muzzle": np.ones(3)},
            {"t": np.full((2, 3), 4, np.int32)},
            {"v": np.full((4, 3), np.nan)},
            {"c": np.zeros((2, 3), np.uint8)},
        ]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                self.load(**changes)

    def test_emitter_and_geometry_share_the_same_frame(self):
        mesh = self.load()
        origin = np.array([2.0, 3.0, 4.0])
        frame = np.array([[0.0, -1.0, 0.0], [1.0, 0.0, 0.0], [0.0, 0.0, 1.0]])
        row = {
            "points": {"muzzle": [0, 0, 0], "grip": origin.tolist()},
            "prop": np.r_[origin, frame.ravel()].tolist(),
            "event": "discharge",
            "ms": 65,
        }
        hidden = {"prop": None, "points": {}}
        pose = object()
        take = mesh.prepare("heavy/Single", [(pose, row), (pose, hidden)])
        rig = SimpleNamespace(prop=("heavy", origin, frame))
        vertices, _, _ = mesh(rig)
        updated = take[0][1]
        self.assertIs(take[0][0], pose)
        self.assertIs(take[1][1], hidden)
        self.assertEqual(updated["points"]["muzzle"], [1, 3, 4])
        np.testing.assert_allclose(vertices.mean(0), updated["points"]["muzzle"])
        self.assertEqual(row["points"]["muzzle"], [0, 0, 0])
        self.assertEqual(updated | {"points": row["points"]}, row)

    def test_other_families_and_nonrigid_attachments_are_rejected(self):
        mesh = self.load()
        for name in ("rocketLauncher", "minigun"):
            with self.assertRaises(ValueError):
                mesh.prepare(name + "/Idle", [])
            with self.assertRaises(ValueError):
                mesh(SimpleNamespace(prop=(name, None, None)))
        for frame in [np.diag([1, 2, 1]), np.diag([-1, 1, 1])]:
            with self.assertRaises(ValueError):
                mesh.prepare(
                    "heavy/Idle",
                    [(None, {"prop": [0, 0, 0] + frame.ravel().tolist()})],
                )


if __name__ == "__main__":
    unittest.main()
