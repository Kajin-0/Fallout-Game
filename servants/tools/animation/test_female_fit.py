import unittest
import numpy as np

from female_fit import rigid_jacobian, step, triangulate
from female_audit import cameras


class TestRegistration(unittest.TestCase):
    def test_signed_views(self):
        p = cameras(27)
        x = np.array([-.5, .26, 1.3])
        q = p @ x
        q[1] = 0
        q[3] += 12
        y = triangulate(p, q, [1, 0, 1, 1, 1, 1], np.zeros(3), 1e-6, .01, 8)
        np.testing.assert_allclose(y, x, atol=.01)
        np.testing.assert_allclose(triangulate(p, q, np.zeros(6), x, 1, 1), x)
        with self.assertRaises(ValueError):
            triangulate(p, q, -np.ones(6), x, 1, 1)

    def test_rotation(self):
        v = np.arange(12).reshape(-1, 3)
        t = np.array([.14, -.2, .05])
        np.testing.assert_allclose(rigid_jacobian(v) @ t, np.cross(t, v))

    def test_step(self):
        a = np.array([[1., 0], [1., 0], [1., 0]])
        t = step(a, np.array([-1, -1, 1e4]), .01, .7)
        self.assertTrue(0 < t[0] < 1)
        self.assertEqual(t[1], 0)
        with self.assertRaises(ValueError):
            step(a, np.full(3, np.nan), 1, 1)
