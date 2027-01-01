import unittest
import numpy as np
from sleeve_section import section, band_motion


class CrossSection(unittest.TestCase):
    def setUp(self):
        t = np.arange(96) * 2 * np.pi / 96
        ring = np.c_[np.cos(t) * 0.054, np.sin(t) * 0.071, t * 0]
        self.tube = np.vstack([ring, ring + [0, 0, 0.2]])
        self.faces = np.array(
            [
                [i, i + 96, 96 + j] if side else [i, j, 96 + j]
                for i in range(96)
                for j in [(i + 1) % 96]
                for side in range(2)
            ]
        )

    def test_ellipse(self):
        d, area = section(self.tube, self.faces, 0.13, rays=192)
        np.testing.assert_allclose(d[[0, 48, 96, 144]], [0.054, 0.071, 0.054, 0.071])
        self.assertAlmostEqual(area, np.pi * 0.054 * 0.071, delta=0.00002)

    def test_no_fill(self):
        for z in [0.06, 0.27]:
            d, area = section(self.tube, self.faces[10:], z)
            self.assertIsNone(area)
            self.assertTrue(np.isnan(d).any())

    def test_tracking(self):
        q = self.tube[:, [1, 0, 2]].copy()
        q[:, 0] *= -1
        q[:, 2] += 0.018
        axial, turn = band_motion(self.tube, q)
        np.testing.assert_allclose(axial, 0.018)
        np.testing.assert_allclose(turn, np.pi / 2)
