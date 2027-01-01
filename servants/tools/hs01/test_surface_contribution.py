import unittest

import numpy as np

from surface_contribution import intervention, component


class ContributionTests(unittest.TestCase):
    def setUp(self):
        self.p = np.zeros((1, 3))
        self.a = np.eye(3)[None]
        self.u = np.zeros((3, 3))
        self.v = self.u.copy()
        self.v[1, :2] = [3, 4]
        self.patch = np.array([True, True, False])
        self.protected = ~self.patch

    def compare(self, p, a):
        return intervention((self.u, self.p, self.a), (self.v, p, a),
                            self.patch, self.protected, threshold=1)

    def test_metric(self):
        result = self.compare(self.p, self.a)
        self.assertAlmostEqual(result['rms'], 5/np.sqrt(2))
        self.assertEqual(result['moved'], 1)
        self.assertEqual(result['peak'], 5)
        np.testing.assert_equal(component(self.v, [0, -2, 0]), [0, -4, 0])

    def test_rejects_other_motion(self):
        with self.assertRaises(ValueError):
            self.compare(self.p + 1.e-12, self.a)
        with self.assertRaises(ValueError):
            self.compare(self.p, self.a[:, ::-1])

    def test_pin_independent_of_threshold(self):
        self.v[2, 2] = 1.e-12
        with self.assertRaises(ValueError):
            self.compare(self.p, self.a)
