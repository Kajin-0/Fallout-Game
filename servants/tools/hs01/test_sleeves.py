"""Data-free tests. Set SLEEVE_LIB to the shared build of sleeve_check.cpp."""
import ctypes as ct
import os
import unittest
import numpy as np
from scipy.spatial import ConvexHull
from contact import Surface
from sleeve_loops import split
from sleeve_bind import diffuse, graph, area


def outward(v):
    f = ConvexHull(v).simplices.copy()
    a, b, c = v[f].transpose(1, 0, 2)
    flip = (np.cross(b-a, c-a) * (a - v.mean(0))).sum(1) < 0
    f[flip] = f[flip, ::-1]
    return f


class TestSleeves(unittest.TestCase):
    def test_uv_seam_on_shared_edge(self):
        v = np.vstack([np.eye(3), np.zeros((1, 3))])
        f = outward(v)
        uv = v[f, :2] + np.arange(4)[:, None, None]
        h, new, u, parent, w, loops = split(v, f, uv, v[:, 2], [.25, .55])
        after = h @ v
        self.assertEqual(len(after), 10)
        edges = np.sort(np.vstack([new[:, [i, (i+1) % 3]] for i in range(3)]), axis=1)
        self.assertTrue(np.all(np.unique(edges, axis=0, return_counts=True)[1] == 2))
        for ring in loops:
            self.assertTrue(np.all(np.unique(ring, return_counts=True)[1] == 2))
        np.testing.assert_allclose(w @ v[f[parent]], after[new], atol=1e-12)
        np.testing.assert_allclose(u, after[new, :2]+parent[:, None, None], atol=1e-12)
        np.testing.assert_allclose(np.bincount(parent, area(after, new)), area(v, f))
        self.assertTrue((np.linalg.det(w) > 0).all())

    def test_fold_does_not_bridge_nearby_sheets(self):
        v = np.array([[0., 0., 0.], [0., .05, 0.], [.05, 0., 0.]])
        v = np.vstack([v, v+[0, 0, .00001]])
        g = graph(v, np.array([[0, 1, 2], [3, 4, 5]]))
        weights = np.array([1., 0., 0., 0., 0., 0.])
        result = diffuse(g, weights, np.array([0., .01, .01, .01, .01, .01]))
        self.assertEqual(result[0], 1.)
        self.assertGreater(result[1], 0.)
        np.testing.assert_array_equal(result[3:], 0.)

    @unittest.skipUnless(os.getenv('SLEEVE_LIB'), 'Build sleeve_check.cpp to include native tests')
    def test_two_closed_boxes(self):
        block = np.array(list(np.ndindex(2, 2, 2)), float)
        f = outward(block)
        top = np.flatnonzero((block[f, 2] == 1).all(1)).astype('i')
        samples = block[f[top]].mean(1)
        for z, expected in [(.8, .1), (1.2, 0.)]:
            v = np.vstack([block, block*[1.2, 1.3, .3] + [-.13, -.16, z]])
            s = Surface(os.environ['SLEEVE_LIB'], v, np.vstack([f, f+8]))
            cuts = np.ascontiguousarray(s.pairs(v), 'i')
            p, i = ct.c_void_p, ct.c_int
            length = np.zeros(len(cuts))
            s.lib.cut_lengths.argtypes = [p, i, p, p]
            s.lib.cut_lengths.restype = None
            s.lib.cut_lengths(s.index, len(cuts), cuts.ctypes.data, length.ctypes.data)
            self.assertAlmostEqual(length.sum(), 4 if expected else 0)
            depth = np.zeros(len(top))
            s.lib.overlap.argtypes = [p, i, i, p, p, p]
            s.lib.overlap.restype = None
            s.lib.overlap(s.index, len(s.f), len(top), top.ctypes.data,
                          samples.ctypes.data, depth.ctypes.data)
            np.testing.assert_allclose(depth, expected, atol=1e-9)


if __name__ == '__main__':
    unittest.main()
