import unittest

import numpy as np

from surface_crease import crease_angles, hinges


class FoldTest(unittest.TestCase):
    def test_flat_bent_and_folded(self):
        f = np.array([[0, 1, 2], [1, 0, 3]])
        pairs, edges = hinges(f)
        self.assertEqual(len(edges), 1)
        for tip, angle in [([0, -1, 0], 0), ([0, 0, 1], 90), ([0, 1, 0], 180)]:
            points = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0], tip])
            np.testing.assert_allclose(crease_angles(points, f, pairs), [angle])
            points[3] = points[0]
            self.assertTrue(np.isnan(crease_angles(points, f, pairs)[0]))

    def test_boundaries(self):
        for f in ([[0, 1, 2]], [[0, 1, 2], [1, 0, 3], [0, 1, 4]]):
            self.assertEqual(hinges(f)[0].shape, (0, 2))

    def test_invalid(self):
        for f in ([[0, 1, 2], [0, 1, 3]], [[0, 1, 1]], [[-1, 1, 2]]):
            with self.assertRaises(ValueError):
                hinges(f)
