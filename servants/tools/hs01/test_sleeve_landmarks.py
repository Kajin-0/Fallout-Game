"""Conventions and ambiguity tests for sleeve material measurements."""
import unittest

import numpy as np

from sleeve_landmarks import angular_distance, chord_turn, compare


class MaterialFrame(unittest.TestCase):
    def test_slip_without_turn(self):
        point = np.array([-.08, .11, 0])
        slip, radius, angle = compare(point, [-.08, .06, 0])
        np.testing.assert_allclose([slip, radius, angle], [-50, 80, 0])

    def test_differential_turn_across_wrap(self):
        self.assertAlmostEqual(angular_distance(-175, 179), 6)
        self.assertAlmostEqual(angular_distance(179, -175), -6)

    def test_eccentric_translation(self):
        points = np.array([[.07, .11, 0], [-.07, .11, 0]])
        shifted = points + [.01, .012, .06]
        self.assertGreater(abs(compare(points, shifted)[2][1]), 30)
        self.assertAlmostEqual(chord_turn(points[0]-points[1], shifted[0]-shifted[1]), 0)

    def test_rotation_in_either_direction(self):
        before = [[.1, 0, 0], [.1, 0, 0]]
        after = [[0, .1, .2], [0, 0, -.07]]
        np.testing.assert_allclose(chord_turn(before, after), [90, -90])

    def test_axial_span_has_no_azimuth(self):
        self.assertTrue(np.isnan(chord_turn([.1, .2, 0], [0, .1, .0001])))


if __name__ == '__main__':
    unittest.main()
