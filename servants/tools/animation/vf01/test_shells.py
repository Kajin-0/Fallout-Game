"""Synthetic checks for the offline export path."""

import unittest

import numpy as np

from .shells import check_closed, pack_weights, split_corners


class ShellTest(unittest.TestCase):
    def setUp(self):
        self.p = np.vstack((np.zeros(3), np.eye(3)))
        self.f = np.array([[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]])

    def test_solid(self):
        t = check_closed(self.p, self.f)
        self.assertEqual(t["edges"], 6)
        self.assertAlmostEqual(t["volume"], 1 / 6)

    def test_bad_topology(self):
        f = self.f
        for faces in [
            f[:-1],
            f[:, ::-1],
            np.vstack((f, f)),
            np.vstack((f[0, ::-1], f[1:])),
        ]:
            with self.assertRaises(ValueError):
                check_closed(self.p, faces)
        with self.assertRaises(ValueError):
            check_closed(
                np.vstack((self.p, -np.eye(3))),
                np.vstack((f, np.where(f, f + 3, 0)[:, ::-1])),
            )

    def test_uv_seam(self):
        uv = self.p[self.f, :2]
        uv[0, 0] = [0.9, 0.3]
        ix, a, t = split_corners(self.f, uv)
        self.assertEqual(len(ix), 5)
        np.testing.assert_array_equal(ix[t], self.f)
        np.testing.assert_array_equal(a[t], uv.astype("<f4"))
        uv[1, 2, 0] = np.nan
        with self.assertRaises(ValueError):
            split_corners(self.f, uv)

    def test_skin(self):
        i, w = pack_weights([[1, 3, 3, 2, 7]])
        np.testing.assert_array_equal(i, [[4, 1, 2, 3]])
        np.testing.assert_allclose(w, np.array([[7, 3, 3, 2]]) / 15)
        self.assertEqual(pack_weights([[1.0]])[1].shape, (1, 4))
        for w in ([-1, 1], [0, 0], [np.inf, 1]):
            with self.assertRaises(ValueError):
                pack_weights([w])

    def test_mixed_valence(self):
        p = np.vstack((self.p, [0, 0, -1]))
        sides = self.f[1:]
        lower = np.where(sides == 3, 4, sides)[:, ::-1]
        solid = check_closed(p, np.vstack([sides, lower]))
        self.assertEqual(solid["edges"], 9)
        self.assertAlmostEqual(solid["volume"], 1 / 3)
