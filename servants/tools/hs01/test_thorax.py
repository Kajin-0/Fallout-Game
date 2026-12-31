import unittest
import numpy as np
from thorax import shortest, blade, normalized


class GuideTests(unittest.TestCase):
    def test_arc(self):
        a = np.random.default_rng(12).normal(size=(100, 3))
        b = np.array([0., 0., 1.])
        c = shortest(b, a)
        np.testing.assert_allclose(c @ b, normalized(a), atol=1e-10)
        np.testing.assert_allclose(np.linalg.det(c), 1, atol=1e-10)
        np.testing.assert_allclose(shortest(b, b), np.eye(3))

    def test_bad_guides(self):
        with self.assertRaises(ValueError):
            shortest(np.zeros(3), np.ones(3))
        with self.assertRaises(ValueError):
            shortest(np.ones(3), -np.ones(3))

    def test_curve_reflection(self):
        t = np.linspace(-12, 12, 15)
        a, y = blade(np.zeros(3), 1, [2., 1.], 38, t, 0*t)
        b, z = blade(np.zeros(3), -1, [2., 1.], 38, t, 0*t)
        np.testing.assert_allclose(a * [-1, 1, 1], b)
        np.testing.assert_allclose(y, -z)
        np.testing.assert_allclose((a[:, 0]/2)**2 + a[:, 1]**2, 1)
        self.assertAlmostEqual(y[7], 0)
