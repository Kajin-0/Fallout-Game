import unittest
import numpy as np
from projected_band import envelope, segment_residual


class BandTests(unittest.TestCase):
    def setUp(self):
        self.cloud = np.vstack((np.eye(3), [0, 0, 0]))
        self.camera = np.array([np.eye(3)[:2]])

    def test_common_origin(self):
        start = envelope(self.cloud, self.camera, 4)
        end = envelope(self.cloud + [2, -4, 9], self.camera, 4)
        np.testing.assert_allclose(end-start, [[2, -4, -2, 4]])

    def test_rigid(self):
        turned = self.cloud[:, [1, 2, 0]] + [1, 8, 3]
        self.assertLess(segment_residual(self.cloud, turned)[1], 1.e-10)
        self.assertGreater(segment_residual(self.cloud, -turned)[0], .1)
        self.assertGreater(segment_residual(self.cloud, turned * 2)[0], .1)

    def test_invalid(self):
        with self.assertRaises(ValueError):
            envelope(self.cloud, self.camera * 2)
        with self.assertRaises(ValueError):
            segment_residual(self.cloud, self.cloud[:3])
