import unittest

import numpy as np

from pivot_audit import local_pivots, pivot_errors


class Pivots(unittest.TestCase):
    def setUp(self):
        self.rest = np.tile(np.eye(4), (3, 1, 1))
        self.rest[:, 0, 3] = [0, 1, 2]
        self.parents = [-1, 0, 1]

    def test_rigid_and_offset(self):
        r = np.eye(4)
        r[:2, :2] = [[0, -1], [1, 0]]
        r[:3, 3] = [4, 2, -1]
        batch = np.stack([r @ self.rest, self.rest])
        batch[1, 2, :3, 3] = [1, 1, 0]
        pivots, lengths = pivot_errors(self.rest, batch, self.parents)
        np.testing.assert_allclose(pivots, [[0, 0], [0, 2 ** .5]])
        np.testing.assert_allclose(lengths, 0)

    def test_length(self):
        shifted = self.rest.copy()
        shifted[2, 0, 3] += .25
        np.testing.assert_allclose(pivot_errors(self.rest, shifted, self.parents)[1], [0, .25])

    def test_reject_cycles(self):
        with self.assertRaises(ValueError):
            local_pivots(self.rest, [-1, 2, 1])
