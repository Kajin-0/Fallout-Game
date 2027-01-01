"""Synthetic checks for material correspondence and memoryless transport."""

import unittest

import numpy as np
from scipy.spatial.transform import Rotation

from .transport import ContactBand, transport


class BandTest(unittest.TestCase):
    def setUp(self):
        self.xyz = np.array(
            [[0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]
        )
        self.f = np.array([[0, 1, 2], [1, 0, 3], [2, 1, 3], [0, 2, 3]], dtype=np.int32)
        self.m = np.array([1, 0, 0, 1], bool)

    def test_reconstruction(self):
        for zone in (np.ones(4, bool), np.arange(4) == 0, np.arange(4) == 2):
            b = ContactBand(self.f, self.m, zone, 0.2)
            xyz = np.vstack([self.xyz, b.rails(self.xyz)])
            actual = xyz[b.faces]
            np.testing.assert_allclose(actual, b.corners(self.xyz[self.f]))
            # Each UV island has a distinct translation, even at common points.
            uv = self.xyz[self.f][..., :2]
            offsets = np.arange(4)[:, None, None]
            np.testing.assert_allclose(
                b.corners(uv + offsets),
                actual[..., :2] + offsets[np.r_[b.preserved, b.parents]],
            )
            edges = (
                b.faces.ravel().astype(int) * len(xyz) + np.roll(b.faces, 1, 1).ravel()
            )
            self.assertEqual(len(edges), len(set(edges)))
            np.testing.assert_array_equal(
                np.sort(edges), np.sort(edges % len(xyz) * len(xyz) + edges // len(xyz))
            )
            areas = np.linalg.det(b.basis)
            self.assertTrue((areas > 0).all())
            np.testing.assert_allclose(
                np.bincount(b.parents, areas, minlength=len(self.f))[
                    np.unique(b.parents)
                ],
                1.0,
            )
            self.assertTrue(np.all(self.m[b.edges[:, 0]] & ~self.m[b.edges[:, 1]]))

    def test_rigid_and_free(self):
        r = np.array([0.4, -0.1, 0.55])
        v = self.xyz
        for a in (0.0, 0.42, 1.0):
            w = transport(v, r, lambda p, a=a: np.full(len(p), a), 4)
            np.testing.assert_allclose(
                Rotation.from_rotvec(r).apply(w),
                Rotation.from_rotvec(a * r).apply(v),
                atol=1e-14,
            )

    def test_repeat_and_reverse(self):
        def f(p):
            return 0.5 + 0.1 * p[:, 1]

        r = np.array([0.0, 0.0, 0.8])
        w = transport(self.xyz, r, f, 32)
        np.testing.assert_array_equal(self.xyz, transport(self.xyz, r * 0, f, 1))
        np.testing.assert_allclose(self.xyz, transport(w, -r, f, 32), atol=1.0e-7)
        np.testing.assert_array_equal(w, transport(self.xyz, r, f, 32))

    def test_invalid(self):
        with self.assertRaises(ValueError):
            ContactBand(self.f, self.m, self.m, 0.5)
        with self.assertRaises(ValueError):
            ContactBand(self.f, self.m, ~np.ones(4, bool), 0.3)
        for field in [lambda p: np.array([0.0]), lambda p: np.full(len(p), np.nan)]:
            with self.assertRaises(ValueError):
                transport(self.xyz, np.ones(3), field, 1)
