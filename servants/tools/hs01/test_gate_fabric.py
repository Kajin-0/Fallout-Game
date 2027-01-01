import unittest
import numpy as np

from gate_fabric import MaterialSlide


class FabricTest(unittest.TestCase):
    def setUp(self):
        self.v = np.array([[0.,0.,0.], [.1,0.,0.], [.1,.1,0.],
                           [0.,.1,0.], [.04,.06,0.]])
        self.f = np.array([[0,1,4],[1,2,4],[2,3,4],[3,0,4]])
        self.active = np.arange(5) == 4
        self.patch = MaterialSlide(self.v, self.f, self.active, .05)

    def test_identity(self):
        np.testing.assert_allclose(self.patch.delta(self.v), 0., atol=1.e-13)
        self.assertEqual(self.patch.ids.tolist(), [4])

    def test_slide_and_rigid_motion(self):
        x = self.v.copy()
        x[4, 0] += .022
        y = self.patch.delta(x)
        self.assertTrue(-.022 < y[0,0] < 0)
        q = np.array([[0.,1.,0.],[0.,0.,1.],[1.,0.,0.]])
        np.testing.assert_allclose(self.patch.delta(x@q+3.), y@q, atol=1.e-13)
        self.assertEqual(y[0,2], 0.)

    def test_invalid_support(self):
        with self.assertRaises(ValueError):
            MaterialSlide(self.v, self.f, self.active, 0.)
        with self.assertRaises(ValueError):
            MaterialSlide(self.v, self.f[:0], self.active, .03)
