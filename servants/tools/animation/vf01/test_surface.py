"""Analytic fixtures for the optional offline surface solver."""

import unittest
from types import SimpleNamespace

import numpy as np

from .surface import Domain, local_setup, refine


class TestPatch(unittest.TestCase):
    def setUp(self):
        self.mesh = SimpleNamespace(
            world=np.array(
                [[0.0, 0.0, 0.0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0.5, 0.5, 0.1]]
            ),
            faces=np.array([[i, (i + 1) % 4, 4] for i in range(4)]),
        )
        self.valid = np.arange(5) == 4
        self.d = Domain(self.mesh, self.valid, (0.1, 10))
        self.weights = np.eye(2)[[0, 0, 1, 1, 0]]
        self.d.setup(self.weights, np.ones(5), 0)

    def test_rigid_transport(self):
        d = self.d
        r = np.array([[0.0, 0, 1], [0, 1, 0], [-1, 0, 0]])
        a = d.xyz @ r.T + [1, 2, 3]
        v = d.reconstruct(a, np.stack([r, r]))
        self.assertEqual(d.j.tolist(), [4])
        np.testing.assert_allclose(v, a[d.j], atol=1e-12)
        local_setup(d)
        np.testing.assert_allclose(refine(d, v, a, 3), v, atol=1e-12)
        np.testing.assert_array_equal(d.xyz, self.mesh.world)

    def test_translation_and_pins(self):
        d = self.d
        a = d.xyz.copy()
        a[d.j] += 2
        before = a.copy()
        v = d.reconstruct(a, np.stack([np.eye(3)] * 2))
        self.assertTrue(np.all((v > d.xyz[d.j]) & (v < a[d.j])))
        np.testing.assert_array_equal(before, a)
        np.testing.assert_allclose(d.smooth(np.ones(5), 1), 1)

    def test_reject_incomplete_input(self):
        with self.assertRaises(ValueError):
            Domain(self.mesh, ~np.ones(5, bool), (1, 2))
        with self.assertRaises(ValueError):
            self.d.setup(self.weights * 0, np.ones(5), 0)
        with self.assertRaises(ValueError):
            self.d.reconstruct(self.d.xyz, np.eye(3)[None])
