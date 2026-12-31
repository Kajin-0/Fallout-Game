import unittest
import numpy as np
from review_binding import validate_skin, geometry_deltas, slide_sections


class BindingChecks(unittest.TestCase):
    def setUp(self):
        self.v = np.vstack([np.zeros(3), np.eye(3)])
        self.f = np.array([[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]])
        self.w = np.ones((4, 1))
        self.b = np.eye(4)[None]

    def test_rigid(self):
        validate_skin(self.v, self.f, self.w, self.b)
        a, e, ratio = geometry_deltas(self.v, self.v + 5, self.f)
        self.assertTrue(np.allclose(a, 1))
        self.assertTrue(np.allclose(e, 0))
        self.assertAlmostEqual(ratio, 1)
        self.assertAlmostEqual(geometry_deltas(self.v, 2*self.v, self.f)[2], 8)

    def test_invalid_skin(self):
        for w, b in [(self.w*.99, self.b), (self.w, self.b*-1),
                     (self.w*np.nan, self.b), (self.w[:-1], self.b)]:
            with self.assertRaises(ValueError):
                validate_skin(self.v, self.f, w, b)

    def test_slices(self):
        shift = slide_sections(self.v, self.v[0], self.v[1], self.v[2], self.v[3])
        np.testing.assert_allclose(shift, self.v[[2, 3, 2, 2]])
        with self.assertRaises(ValueError):
            slide_sections(self.v, self.v[1], self.v[1], self.v[0], self.v[2])
