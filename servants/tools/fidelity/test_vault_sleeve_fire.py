"""Neutral, rigid and fixed-boundary fixtures without private character data."""

import unittest

import numpy as np

from vault_sleeve_fire import Sleeve


class SleeveTest(unittest.TestCase):
    def setUp(self):
        self.rest = np.array([
            [.22, -.11, 1.28], [.23, -.11, 1.28], [.23, -.11, 1.29],
            [.22, -.11, 1.29], [.22, -.111, 1.28], [-.22, -.11, 1.28]
        ])
        faces = np.array([[0, 1, 2], [2, 3, 0], [3, 4, 5]])
        self.frames = np.tile(np.eye(3), (20, 1, 1))
        weights = np.zeros((6, 20))
        weights[:, 5] = 1
        self.s = Sleeve(self.rest, faces, weights, np.array([0, 0, 0, 1, 0, 0], bool))

    def test_boundary(self):
        np.testing.assert_array_equal(self.s.index, [0, 1, 2, 4])

    def test_rigid(self):
        self.frames[5] = [[0, -1, 0], [1, 0, 0], [0, 0, 1]]
        posed = self.rest @ self.frames[5].T + [0.01, 0.016, -0.029]
        d = self.s.offset(self.rest, posed, self.frames)
        np.testing.assert_allclose(d, 0, atol=1e-12)

    def test_fold_and_neutral(self):
        p = self.rest.copy()
        p[0, 1] += 0.04
        delta = self.s.offset(self.rest, p, self.frames)
        self.assertLess(delta[0, 1], 0)
        # The neighbouring flap is separated by a pinned seam.
        np.testing.assert_array_equal(delta[-1], 0)
        np.testing.assert_array_equal(self.s.offset(self.rest, self.rest, self.frames), 0)


if __name__ == "__main__":
    unittest.main()
