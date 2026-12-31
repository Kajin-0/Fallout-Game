import unittest
import numpy as np

from held_fit_audit import verify_pair


class HeldFit(unittest.TestCase):
    def test_controls(self):
        m = np.tile(np.eye(4), (20, 1, 1))
        t = np.r_[np.zeros(3), np.eye(3).ravel()]
        row = dict(prop=t, points=dict(muzzle=[0, 1, 0]), ms=48)
        source = m, row
        tip = np.array([0., 1., 0.])
        verify_pair(source, source, tip)
        for key, value in [
            ("ms", 46), ("event", "impact"), ("prop", None),
            ("prop", t * 1.01), ("prop", -t),
            ("points", dict(muzzle=[0, .9, 0])),
            ("fitted", [np.ones((32, 3)), None]),
        ]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                verify_pair(source, (m, dict(row, **{key: value})), tip)
        for j in (0, 3, 7, 9, 11, 17):
            n = m.copy()
            n[j, 0, 3] += .02
            with self.assertRaises(ValueError):
                verify_pair(source, (n, row), tip)
