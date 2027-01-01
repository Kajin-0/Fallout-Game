import unittest
import numpy as np
from gate_contour import PatchTransport, target_offset


class TestContour(unittest.TestCase):
    def setUp(self):
        x, y = np.meshgrid(np.arange(9), np.arange(9))
        self.v = np.stack((x, y, x*x*.015), -1).reshape(-1, 3)*.008
        i = (x+9*y)[:-1, :-1].ravel()[:, None]
        triangles = np.concatenate((i+[0, 1, 9], i+[9, 1, 10]))
        self.active = ((x-4)**2+(y-4)**2 < 12).ravel()
        self.patch = PatchTransport(self.v, triangles, .018, self.active.astype(float))
        self.rot = np.array([[0., 1., 0.], [0., 0., 1.], [1., 0., 0.]])
        self.m = np.array([2., 1., 1.])

    def test_rigid(self):
        p = self.v @ self.rot.T+self.m
        np.testing.assert_allclose(self.patch.apply(p), p, atol=1.e-11)
        d = target_offset(self.v, (np.zeros(3), np.eye(3)),
                          p, (self.m, self.rot), .02)
        np.testing.assert_allclose(d, 0., atol=1.e-13)

    def test_kink(self):
        p = self.v.copy()
        p[40, 2] += .008
        z = self.patch.apply(p)
        self.assertLess(abs(z[40, 2]-self.v[40, 2]), .003)
        np.testing.assert_array_equal(z[~self.active], p[~self.active])
        np.testing.assert_allclose(self.patch.apply(p @ self.rot+self.m),
                                   z @ self.rot+self.m, atol=1.e-11)
