import unittest
import numpy as np
from scipy.spatial.transform import Rotation
from hinge_study import Comparison, frame


class Tests(unittest.TestCase):
    def setUp(self):
        self.points = np.array([[0., 1., 0.], [2., 1., 0.]])
        self.p = np.array([[1., 0., 0.], [1., 0., 0.]])
        self.bench = Comparison(self.points, self.p, [[.5, .5], [1., 0.]])

    def test_common_rigid(self):
        r = Rotation.from_rotvec([.2, .3, .4]).as_matrix()
        for x in self.bench.apply(self.p@r.T+2, np.array([r, r])):
            np.testing.assert_allclose(x, self.points@r.T+2)

    def test_sign_and_midpoint(self):
        r = Rotation.from_euler("x", [[0.], [120.]], degrees=True).as_matrix()
        linear, rigid, hybrid = self.bench.apply(self.p, r)
        self.assertAlmostEqual(np.linalg.norm(linear[0]), .5)
        self.assertAlmostEqual(np.linalg.norm(rigid[0]), 1.)
        np.testing.assert_allclose(hybrid, (linear+rigid)/2)
        for signs in ([1,-1], [-1,1], [-1,-1]):
            np.testing.assert_allclose(self.bench.apply(self.p, r, signs)[1], rigid)

    def test_extension(self):
        ref = np.diag([-1., 1., -1.])
        for offset in [0., 1.e-9, 1.e-6]:
            b = frame(np.array([0,0,1.]), np.zeros(3),
                      np.array([0., -offset, -1.]), np.array([1.,0,0]))
            np.testing.assert_allclose(b, ref, atol=1.e-6)

    def test_missing_mass(self):
        with self.assertRaises(ValueError):
            Comparison(self.points, self.p, [[0.,0.],[.5,.5]])
