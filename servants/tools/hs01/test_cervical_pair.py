import unittest
import numpy as np
from cervical_pair import isolate, cubic_weights


class PairTest(unittest.TestCase):
    def setUp(self):
        self.neutral = np.zeros((4, 3)), np.zeros((3, 3)), np.tile(np.eye(3), (3, 1, 1))
        self.active = [x.copy() for x in self.neutral]
        self.active[1][1] = (0, 0, 1)

    def test_matching(self):
        self.active[0][2] = (3, 4, 0)
        dist, pos, basis = isolate(self.active, self.neutral, [1])
        np.testing.assert_array_equal(dist, [0, 0, 5, 0])
        self.assertEqual((pos, basis), (0, 0))

    def test_leak(self):
        for part in (1, 2):
            with self.subTest(part=part):
                alt = [x.copy() for x in self.active]
                alt[part][0] += .01
                with self.assertRaises(ValueError):
                    isolate(alt, self.neutral, [1])

    def test_invalid(self):
        for links in ([], [-1], [3], [1, 1], [0, 1, 2]):
            with self.assertRaises(ValueError):
                isolate(self.active, self.neutral, links)

    def test_weights(self):
        t = np.linspace(0, 1, 75)
        w = cubic_weights(t)
        np.testing.assert_allclose(w.sum(axis=1), 1)
        np.testing.assert_array_equal(w[[0, -1]], np.eye(5)[[0, -1]])
        np.testing.assert_allclose(w @ np.linspace(0, 1, 5), t)
        with self.assertRaises(ValueError):
            cubic_weights([np.nan])
