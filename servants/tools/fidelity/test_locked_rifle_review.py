import unittest
from types import SimpleNamespace
from tempfile import TemporaryDirectory
from pathlib import Path
from hashlib import sha256
import numpy as np
from locked_rifle_review import LockedRifle


class Rigidity(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.file = Path(folder.name) / "synthetic.npz"
        np.savez(
            self.file,
            v=np.eye(3, dtype="f"),
            t=np.array([[0, 1, 2]], "i"),
            c=np.zeros((1, 4), "B"),
            grip=[0, 0, 0],
            support=[0, 1, 0],
            muzzle=[0, 2, 0],
        )
        self.model = LockedRifle(self.file, sha256(self.file.read_bytes()).hexdigest())
        self.row = dict(prop=[1], points={"other": [0]})

    def test_bad_inputs(self):
        with self.assertRaises(ValueError):
            LockedRifle(self.file, "wrong")
        for a in [self.model.v, self.model.c, self.model.t]:
            with self.assertRaises(ValueError):
                a.flags.writeable = True

    def test_forbid_shear_scale_mirror(self):
        for m in (
            np.diag([1.001, 1, 1]),
            -np.eye(3),
            np.eye(3) * 2,
            np.eye(3) + 0.01,
            np.full((3, 3), np.nan),
        ):
            with self.assertRaises(ValueError):
                self.model.placed(self.row, np.zeros(3), m)

    def test_socket_and_placement(self):
        o = np.array([2, 3, 4])
        g = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1]])
        r = self.model.placed(self.row, o, g)
        self.assertEqual(self.row["points"], {"other": [0]})
        q = SimpleNamespace(prop=("huntingRifle", o, g), notes=r["points"])
        v, t, c = self.model(q)
        self.assertIs(t, self.model.t)
        self.assertIs(c, self.model.c)
        np.testing.assert_allclose((v - o) @ g, self.model.v)
        self.assertEqual(q.notes["muzzle"], [0.0, 3.0, 4.0])
        q.prop = ("heavy", o, g)
        with self.assertRaises(ValueError):
            self.model(q)
        q.prop = ("huntingRifle", o + 1, g)
        with self.assertRaises(ValueError):
            self.model(q)
