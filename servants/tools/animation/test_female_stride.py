import unittest
import numpy as np
from female_stride import hinge, steps, smooth_track


class MotionTest(unittest.TestCase):
    def test_plant_and_wrap(self):
        t = [[0, .3], [0, .1], [0, -.1]]
        np.testing.assert_allclose(steps(t, [0, .2], True), [[0, 0], [0, 0], [0, .6]], atol=1e-8)
        with self.assertRaises(ValueError):
            steps(t, [[0, .2]], True)

    def test_contact_residual(self):
        for z in (.1, .8, 2):
            e, w, miss = hinge(.4, .5, [0, z, 0], [0, 1, -1], .3)
            self.assertAlmostEqual(np.linalg.norm(e), .4)
            self.assertAlmostEqual(np.linalg.norm(e - w), .5)
            self.assertLessEqual(e[2], 0)
            np.testing.assert_allclose(w + miss, [0, z, 0])
        self.assertGreater(miss[1], 1.1)
        with self.assertRaises(ValueError):
            hinge(.4, .5, [0, 2, 0], [0, 1, 0])

    def test_acceleration(self):
        a = np.array([0, .1, .4, .2, .7, .3])
        w = np.array([10, 1, 1, 1, 10, 1])
        x = smooth_track(a, w, .4, True)
        self.assertLess(np.linalg.norm(np.diff(x, 2)), np.linalg.norm(np.diff(a, 2)))
        np.testing.assert_allclose(np.roll(x, 2), smooth_track(np.roll(a, 2), np.roll(w, 2), .4, True))
        np.testing.assert_allclose(smooth_track(np.arange(6), w, 1), np.arange(6), atol=1e-10)

    def test_pole_and_extension(self):
        from female_stride import elbow_plane
        for sign in [-1, 1]:
            length, angle, pole = elbow_plane([0, 0, 0], [1, sign, 0], [2, 0, 0])
            np.testing.assert_allclose([length, angle], [2, 90])
            np.testing.assert_allclose(pole, [0, sign, 0])
        for end in [0, 2]:
            self.assertIsNone(elbow_plane([0]*3, [1, 0, 0], [end, 0, 0])[2])
        self.assertIsNone(elbow_plane([0]*3, [1, .001, 0], [2, 0, 0], .01)[2])
        with self.assertRaises(ValueError):
            elbow_plane([0]*3, [0]*3, [1]*3)

    def test_paired_edges(self):
        from female_stride import edge_ratios
        origin = [[0, 0, 0], [0, 1, 0], [0, 2, 0]]
        frame = [[0, 0, 0], [0, 0, 0], [0, 3, 0]]
        edges = [[1, 0], [1, 2], [2, 1], [2, 2]]
        ratios = edge_ratios(origin, frame, edges, [False, True, False])
        np.testing.assert_array_equal(ratios, [0, 3])
        for bad in [[[1, -1]], [[1, 4]], [[.2, 1]], [[2, 2]]]:
            with self.assertRaises(ValueError):
                edge_ratios(origin, frame, bad, [True]*3)
