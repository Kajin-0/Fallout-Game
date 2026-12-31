"""Regression tests for SMG baking. Uses only synthetic transforms."""
import unittest
import numpy as np

from shared_smg import GRASP_OFFSET, fit_grasp, resident_grasp


class GripTest(unittest.TestCase):
    def setUp(self):
        self.m = np.repeat(np.eye(4)[None], 14, axis=0)
        self.m[6, :3, 3] = (.25, .1, 0)
        self.m[7, :3, 3] = (.5, 0, 0)
        self.axes = np.array([[0., -1., 0.], [1., 0., 0.], [0., 0., 1.]])
        self.row = dict(prop=[.5, 0, 0, *self.axes.ravel()], hands=['trigger+', 'open'])

    def test_moved_wrist(self):
        old = self.m.copy()
        p = fit_grasp(self.m, self.row)
        np.testing.assert_array_equal(self.m, old)
        np.testing.assert_array_equal(p[:5], old[:5])
        np.testing.assert_array_equal(p[8:], old[8:])
        np.testing.assert_array_equal(p[7, :3, :3], old[7, :3, :3])
        np.testing.assert_allclose(p[7, :3, 3], old[7, :3, 3] + self.axes @ GRASP_OFFSET)
        for i in (5, 6):
            bone = old[i+1, :3, 3] - old[i, :3, 3]
            np.testing.assert_allclose(p[i, :3, :3] @ bone, p[i+1, :3, 3]-p[i, :3, 3])
            self.assertAlmostEqual(np.linalg.det(p[i, :3, :3]), 1.)

    def test_unheld(self):
        for row in (dict(self.row, prop=None), dict(self.row, hands=['open', 'open'])):
            self.assertIs(self.m, fit_grasp(self.m, row))

    def test_resident(self):
        pivots = np.zeros((14, 3))
        pivots[12] = self.m[6, :3, 3]
        hand = self.m[7, :3, 3]
        p = resident_grasp(self.m, pivots, hand, self.axes)
        np.testing.assert_allclose(p[12, :3, :3] @ hand + p[12, :3, 3],
                                   hand + self.axes @ GRASP_OFFSET, atol=1e-10)

    def test_reach_limit(self):
        self.m[6, 1, 3] = .001
        p = fit_grasp(self.m, dict(self.row, prop=[0, 0, 0, *self.axes.T.ravel()]))
        for i in (5, 6):
            self.assertAlmostEqual(np.linalg.norm(p[i+1,:3,3]-p[i,:3,3]), np.hypot(.25, .001))


if __name__ == '__main__':
    unittest.main()
