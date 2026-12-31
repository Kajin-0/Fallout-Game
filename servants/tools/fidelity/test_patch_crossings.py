"""Synthetic fixtures for patch_crossings.cpp. No character files needed."""
import ctypes as ct
from pathlib import Path
import subprocess
import tempfile
import unittest

import numpy as np


class PatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp:
            so = str(Path(tmp) / "test.so")
            subprocess.run(["g++", "-std=c++17", "-shared", "-fPIC",
                            str(Path(__file__).with_name("patch_crossings.cpp")),
                            "-o", so], check=True)
            cls.lib = ct.CDLL(so)
            cls.check = cls.lib.patch_crossings
            cls.check.argtypes = [ct.c_int, ct.c_void_p, ct.c_void_p, ct.c_void_p,
                                  ct.c_int, ct.c_void_p]

    def evaluate(self, edits, capacity=4, shared=False):
        vertices = [[-3, -2, 0], [3, -2, 0], [0, 4, 0],
                    [0, 0, -1], [.1, 0, 1], [0, 5, .1],
                    [1, 0, 0], [1.3, 0, 0], [1, .45, 0]]
        # Third triangle is coplanar. Additional triangles exercise tree subdivision.
        vertices.extend([[x, y, .8] for x in range(14, 42, 3) for y in range(3)])
        v = np.array(vertices, dtype='d')
        tri = np.arange(len(v), dtype='i').reshape(-1, 3)
        if shared:
            tri[1, 2] = 0
        use = np.zeros(len(tri), 'B')
        use[edits] = 1
        out = np.full((4, 2), -1, 'i')
        count = self.check(len(tri), v.ctypes.data, tri.ctypes.data, use.ctypes.data,
                           capacity, out.ctypes.data)
        return count, out.tolist()

    def test_count_once_and_limit(self):
        for mask in [[0], [1], [0, 1], [0, 1, 12]]:
            count, data = self.evaluate(mask)
            self.assertEqual(count, 1)
            self.assertEqual(data[0], [0, 1])
            count, data = self.evaluate(mask, 0)
            self.assertEqual(count, 1)
            self.assertEqual(data[0], [-1, -1])

    def test_untouched_and_adjacent(self):
        self.assertEqual(self.evaluate([])[0], 0)
        self.assertEqual(self.evaluate([12])[0], 0)
        self.assertEqual(self.evaluate([0], shared=True)[0], 0)
