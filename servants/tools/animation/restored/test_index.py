"""Run with the offline bake environment. No private inputs are required."""
import unittest
import numpy as np
from anatomy import render_index


class SurfaceTests(unittest.TestCase):
    def setUp(self):
        # Two independently moving triangular surfaces within one sample.
        self.v = np.array([[0,0,z] for z in (0,.01)] +
                          [[1,0,z] for z in (0,.01)] +
                          [[0,1,z] for z in (0,.01)])
        self.f = np.array([[0,2,4],[1,3,5]])
        self.uv = self.v[self.f,:2]
        self.rigid = np.zeros(6, bool)

    def test_touching_limbs(self):
        ids, tri, tex = render_index(self.v,self.f,self.uv,self.rigid,.2,[0,1]*3)
        np.testing.assert_array_equal(ids[tri],self.f)
        np.testing.assert_array_equal(tex,self.uv)
        self.assertFalse(set(tri[0]) & set(tri[1]))

    def test_one_region_still_reduces(self):
        ids, _, _ = render_index(self.v,self.f,self.uv,self.rigid,.2,[0]*6)
        self.assertEqual(len(ids),3)
        self.rigid[0] = True
        ids, tri, _ = render_index(self.v,self.f,self.uv,self.rigid,.2)
        self.assertEqual(ids[tri][0,0],0)
        self.assertEqual(ids[tri][1,0],1)

    def test_partial_regions_fail(self):
        with self.assertRaises(ValueError):
            render_index(self.v,self.f,self.uv,self.rigid,.2,[0,1])


if __name__ == '__main__':
    unittest.main()
