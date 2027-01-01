import unittest
import numpy as np
from scipy.sparse import csr_matrix
from sleeve_gusset import (fold_pattern, length, material_neighbourhood, stretches,
                           cut_texture_cells, seat_return)


class ClothTests(unittest.TestCase):
    def test_metric(self):
        v = np.array([[0.,0.,0.],[.03,0.,0.],[0.,.04,0.],[.05,.04,0.]])
        f = np.array([[0,1,2],[1,3,2]])
        # Shear from the choice of triangle basis cannot change the result.
        actual = stretches(v, (v*[2.,.5,1.])[:,[2,1,0]] + 1., f)
        np.testing.assert_allclose(actual, [[2.,.5],[2.,.5]])
        empty = csr_matrix((len(v),len(v)))
        self.assertEqual(material_neighbourhood(empty,f,[0,1,2]).tolist(),[True,False])

    def test_fold(self):
        v = np.array([[.18,0,1.22],[.197,0,1.27],[.2,0,1.29],
                      [.203,0,1.27],[.22,0,1.22],[.2,-.2,1.29]])
        chain = np.arange(5)
        work = v.copy()
        work[:5,2] = np.linspace(1.2,1.6,5)
        for s in (1,-1):
            p = fold_pattern(v*[s,1,1],work*[s,1,1],chain,s)*[s,1,1]
            np.testing.assert_equal(p[[0,4,5]],v[[0,4,5]])
            self.assertGreater(length(p,chain),length(v,chain)+.050)
            self.assertGreater(p[3,0]-p[1,0],.006)
            seated = seat_return(v*[s,1,1], p*[s,1,1], chain, s)*[s,1,1]
            np.testing.assert_allclose(seated[[0,4,5]],v[[0,4,5]])

    def test_detail(self):
        v = np.eye(4,3)
        m = csr_matrix(np.vstack([np.eye(3), [.2,.5,.3]]))
        cut = cut_texture_cells(v, [(np.arange(4),m)])
        np.testing.assert_array_equal(cut[:3], v[:3])
        np.testing.assert_allclose(cut[3], [.2,.5,.3])
        np.testing.assert_array_equal(v[3], np.zeros(3))


if __name__ == '__main__':
    unittest.main()
