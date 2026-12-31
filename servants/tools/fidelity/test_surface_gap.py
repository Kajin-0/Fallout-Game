"""Surface clearance fixtures with known interior and boundary minima."""
import ctypes as ct
from pathlib import Path
import subprocess
import tempfile
import unittest

import numpy as np


class GapTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        work = tempfile.TemporaryDirectory()
        cls.addClassCleanup(work.cleanup)
        lib = Path(work.name, 'gap.so')
        src = Path(__file__).with_name('surface_gap.cpp')
        subprocess.run(['g++', '-O2', '-shared', '-fPIC', src, '-o', lib], check=True)
        cls.gap = ct.CDLL(str(lib)).surface_gap
        cls.gap.argtypes = [ct.c_int, ct.c_void_p, ct.c_int, ct.c_void_p, ct.c_void_p]
        cls.base = np.array([[0., 0, 0], [4, 0, 0], [0, 4, 0]])

    def check(self, a, b, hits, gap):
        for x, y in [(a, b), (b, a)]:
            x, y = [np.ascontiguousarray(t, dtype='d').reshape(-1, 3, 3) for t in (x, y)]
            distance = ct.c_double()
            self.assertEqual(self.gap(len(x), x.ctypes.data, len(y), y.ctypes.data,
                                     ct.byref(distance)), hits)
            self.assertAlmostEqual(distance.value, gap, places=10)

    def test_face(self):
        self.check(self.base, [[1, 1, 0.125], [2, 1, 3], [1, 2, 3]], 0, 0.125)

    def test_edges(self):
        self.check(self.base, [[2, -1, 1], [2, 1, 1], [3, 0, 2]], 0, 1)
        self.check(self.base, [[2, -1, 0], [2, -1, 1], [2, -2, 1]], 0, 1)

    def test_contact_and_degenerate(self):
        self.check(self.base, self.base, 0, 0)
        self.check(self.base, [[4, 0, 3]] * 3, 0, 3)
        self.check(self.base, [[2, 1, 0]] * 3, 0, 0)

    def test_tree_visits_all_crossings(self):
        slab = [self.base + [0, 0, i] for i in range(20)]
        self.check(slab, [[[1, 1, -1], [1, 1, 21], [3, 1, 3]]], 20, 0)
        self.check(slab, self.base + [0, 0, 23], 0, 4)

    def test_skew_edges_closest_only_in_their_interiors(self):
        # Both long edges are interior to the projected overlap. No vertex
        # of either triangle projects onto the other triangle.
        a = [[-3, 0, 0], [3, 0, 0], [2, 0, -1]]
        b = [[0, -2, 0.04], [0, 2, 0.04], [0, 1, 2]]
        self.check(a, b, 0, 0.04)

    def test_empty_input_is_rejected(self):
        self.assertEqual(self.gap(0, None, 0, None, None), -1)
