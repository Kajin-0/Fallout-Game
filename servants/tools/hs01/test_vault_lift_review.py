"""Analytic shoulder and collar fixtures. No actor assets are required."""

import unittest
from types import SimpleNamespace

import numpy as np
from scipy.spatial.transform import Rotation
from vault_lift_review import bind


class SupportTest(unittest.TestCase):
    def setUp(self):
        self.v = np.array(
            [
                [0.273, -0.032, 1.425],
                [0, 0.063, 1.615],
                [0, 0.02, 1.55],
                [0.16, 0, 0.54],
                [-0.273, -0.032, 1.425],
            ]
        )
        self.a = np.tile(np.eye(3), (76, 1, 1))
        self.p = np.zeros((76, 3))
        for x, g in [(0.216, 14), (-0.216, 46)]:
            self.p[[g, g + 3, g + 5]] = [[x, 0, 1.48], [x, 0, 1.18], [x, 0.1, 0.9]]
        self.head = np.array([False, True, False, False, False])
        ids = np.array([1, 2])
        self.run = bind(
            SimpleNamespace(A=self.a),
            self.p,
            self.v,
            self.head,
            lambda: (ids, np.full((2, 2), 0.5)),
            lambda active, neutral, protect: active,
        )

    def test_unchanged_at_rest(self):
        np.testing.assert_array_equal(self.run(self.v, self.p, self.a), self.v)

    def test_lift(self):
        a = self.a.copy()
        p = self.p.copy()
        a[14] = Rotation.from_euler("x", 120, degrees=True).as_matrix()
        p[[17, 19]] = (p[[17, 19]] - p[14]) @ a[14].T + p[14]
        v = self.v.copy()
        v[0] = a[14] @ (v[0] - p[14]) + p[14]
        lifted = self.run(v, p, a)
        self.assertGreater(lifted[0, 0], v[0, 0])
        np.testing.assert_array_equal(lifted[1:], v[1:])
        p[19] = 2 * p[17] - p[14]
        np.testing.assert_array_equal(self.run(v, p, a), v)

    def test_pair_required_and_head_frozen(self):
        a = self.a.copy()
        a[11] = Rotation.from_euler("z", 0.8).as_matrix()
        with self.assertRaises(ValueError):
            self.run(self.v, self.p, a)
        v = self.v.copy()
        v[2, 0] = 0.02
        w = self.run(v, self.p, a, self.v)
        np.testing.assert_array_equal(w[[0, 1, 3, 4]], v[[0, 1, 3, 4]])
        self.assertLess(abs(w[2, 0]), 0.02)
