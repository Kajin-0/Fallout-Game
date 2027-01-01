"""Synthetic tests for offline boundary transport."""

import unittest
from types import SimpleNamespace

import numpy as np

from .bending import Extension
from .surface import Domain


class Transport(unittest.TestCase):
    def setUp(self):
        x, y = np.indices((6, 6)).reshape(2, -1)
        points = np.column_stack((x, y, 0.02 * x * y))
        inner = (x > 0) & (y > 0) & (x < 5) & (y < 5)
        f = np.array(
            [
                t
                for j in np.where((x < 5) & (y < 5))[0]
                for t in ((j, j + 6, j + 7), (j, j + 7, j + 1))
            ]
        )
        self.domain = d = Domain(
            SimpleNamespace(world=points, faces=f), inner, (0.01, 4.0)
        )
        self.spin = np.broadcast_to(np.eye(3), (len(d.ids), 3, 3)).copy()
        self.solve = Extension(d, np.linspace(0.0, 1.0, len(d.ids)), 3.0)

    def test_rigid_transport(self):
        d = self.domain
        turn = np.array([[0.0, -1.0, 0.0], [1.0, 0.0, 0.0], [0.0, 0.0, 1.0]])
        goal = d.xyz @ turn.T + [1.0, 5.0, 3.0]
        original = goal.copy()
        self.spin[:] = turn
        np.testing.assert_allclose(self.solve.rotations(goal), self.spin, atol=1e-10)
        for n in (0, 2):
            np.testing.assert_allclose(
                self.solve.fit(goal, self.spin, n), goal[d.valid], atol=1e-10
            )
        np.testing.assert_array_equal(goal, original)

    def test_moving_boundary(self):
        d = self.domain
        p = d.xyz.copy()
        p[p[:, 0] == 0, 2] += 1
        result = self.solve.fit(p, self.spin, 2)
        delta = (result - d.xyz[d.valid])[:, 2]
        np.testing.assert_array_equal(self.solve.ids, d.ids[d.valid])
        self.assertTrue((delta > 0).all())
        self.assertGreater(delta[0], delta[-1])
        np.testing.assert_allclose(
            self.solve.fit(d.xyz, self.spin, 1), d.xyz[d.valid], atol=1e-10
        )

    def test_reject_invalid_parameters(self):
        d = self.domain
        for b, t in ((-1.0, 1.0), (0.0, 0.0), (1.0, np.inf), (1.0, np.nan)):
            with self.assertRaises(ValueError):
                Extension(d, b, t)
        for r, k in ((self.spin, -1), (self.spin[:-1], 0), (-self.spin, 1)):
            with self.assertRaises(ValueError):
                self.solve.fit(d.xyz, r, k)
        with self.assertRaises(ValueError):
            self.solve.fit(d.xyz[1:], self.spin, 1)
