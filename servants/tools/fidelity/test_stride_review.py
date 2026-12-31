import unittest

import numpy as np
from scipy.spatial.transform import Rotation

from stride_review import articulation, envelope, periodic, rigid


class StrideTests(unittest.TestCase):
    def test_full_and_hinge(self):
        rng = np.random.default_rng(490)
        points = rng.normal(size=(80, 3))
        pivot = np.array([4., -2., 3.])
        parent = [rigid(points, points)] * 3
        for hinge in [True, False]:
            axes = np.tile([1., 0., 0.], (3, 1)) if hinge else np.eye(3)
            child = []
            for r in Rotation.from_rotvec(axes).as_matrix():
                fit = rigid(points, (points-pivot) @ r.T + pivot)
                self.assertLess(fit[2], 1e-12)
                child.append(fit)
            x, projection, err = articulation(parent, child, np.zeros(3))
            self.assertLess(err, 1e-12)
            np.testing.assert_allclose(x, [0, -2, 3] if hinge else pivot, atol=1e-11)
            np.testing.assert_allclose(projection, np.diag([int(not hinge), 1, 1]), atol=1e-11)

    def test_stationary(self):
        s = [(np.eye(3), np.zeros(3))]
        p, resolution, rms = articulation(s, s, np.ones(3))
        np.testing.assert_array_equal(p, 1.)
        np.testing.assert_array_equal(resolution, 0.)
        self.assertEqual(rms, 0.)

    def test_wrap(self):
        d, acc = periodic([1, 2, 7])
        np.testing.assert_array_equal(d, [1, 5, -6])
        np.testing.assert_array_equal(acc, [7, 4, -11])

    def test_sides(self):
        cloud = [[-1, 2, 0], [3, -5, 0]]
        np.testing.assert_array_equal(envelope(cloud, -1, 100), [1, 2, 5])
        np.testing.assert_array_equal(envelope(cloud, 1, 100), [3, 2, 5])

    def test_bad_data(self):
        with self.assertRaises(ValueError):
            rigid(np.ones((4, 3)), np.ones((4, 3)))
        with self.assertRaises(ValueError):
            periodic([0, 1, np.nan])
