import unittest
import numpy as np
from band_rotation import band_rotation


class RotationTests(unittest.TestCase):
    def setUp(self):
        self.ring = np.array([[3., 0, 0], [-3, 0, 0], [0, 2, 0], [0, -2, 0]])
        self.z = [0, 0, 1]
        self.rx = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]])

    def test_separate_swing_from_signed_twist(self):
        a = self.ring
        for sign in [-1, 1]:
            turn = np.array([[0, -sign, 0], [sign, 0, 0], [0, 0, 1]])
            parent = self.rx @ turn
            first = a, a @ parent.T + 3
            second = a + self.z, a @ (parent @ self.rx @ turn).T - 7
            np.testing.assert_allclose(band_rotation(first, second, self.z), [90, 90*sign])

    def test_common_scale_and_turn(self):
        a = self.ring
        first = a, a @ self.rx.T
        np.testing.assert_allclose(band_rotation(first, (a, 2*first[1]+1), self.z), 0, atol=1e-9)

    def test_ambiguous(self):
        a = self.ring
        for b in [np.zeros_like(a), a @ self.rx @ self.rx, a * np.nan]:
            with self.assertRaises(ValueError):
                band_rotation((a, a), (a, b), self.z)
