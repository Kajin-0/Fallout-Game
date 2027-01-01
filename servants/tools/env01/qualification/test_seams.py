import unittest

import numpy as np

from seams import contrast, masks


class TestEdges(unittest.TestCase):
    def test_sampling(self):
        edge, mid = masks((120, 200), [0, 0], dict(x=0, y=0),
                          (32/84, 12/32), 0, ['0,0', '1,0'])
        self.assertTrue(edge[60, 164])  # U = 1, V = 1/2
        self.assertFalse(edge[60, 116])
        self.assertTrue(mid[66, 140])
        self.assertFalse(np.any(mid & edge))
        self.assertFalse(edge[0].any())

    def test_contrast(self):
        rgb = np.zeros((8, 8, 3), np.uint8)
        self.assertFalse(contrast(rgb).any())
        rgb[:, 4:] = 200
        self.assertEqual(contrast(rgb)[4, 3], 50.)
        self.assertEqual(contrast(rgb)[4, 4], 50.)
        self.assertEqual(contrast(rgb)[4, 5], 0.)
