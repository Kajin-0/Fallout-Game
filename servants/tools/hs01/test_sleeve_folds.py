"""Synthetic annular panel tests, independent of any character assets."""
import unittest
from types import SimpleNamespace

import numpy as np
from scipy.spatial.transform import Rotation
from sleeve_folds import Fold, shoulder_border


class FoldTest(unittest.TestCase):
    def setUp(self):
        axes = np.tile(np.eye(3), (76, 1, 1))
        axes[14] = Rotation.from_euler('x', -90, degrees=True).as_matrix()
        t = np.repeat(np.arange(1, 32) / 32, 88)
        u = np.tile(np.arange(88) / 88, 31)
        # Half cells must follow the same correction as the main grid.
        t = np.r_[t, .25]
        u = np.r_[u, 1.5/88]
        self.arm = SimpleNamespace(t=t, angle=u, n=len(t), sign=1, j=14,
                                   rig=SimpleNamespace(A=axes))
        self.p = np.zeros((76, 3))
        self.p[7, 2] = 1.4
        self.p[14] = [.21, 0, 1.5]
        x = .2 + .06*np.cos(2*np.pi*u)
        y = .06*np.sin(2*np.pi*u)
        points = np.column_stack([x, y, 1.46 - .25*t])
        self.v = np.vstack([[[.16, .02, 1.3], [.14, -.15, 1.3]], points])
        self.fold = Fold(self.v, self.arm, 2, 2, np.array([True, False]))
        self.a = axes.copy()
        self.a[14] = np.eye(3)

    def test_fixed_regions_and_neutral(self):
        v = self.v.copy()
        self.fold.apply(v, self.p, self.arm.rig.A)
        np.testing.assert_array_equal(v, self.v)
        self.fold.apply(v, self.p, self.a)
        # Locked vertex, dorsal marking and distal rings.
        np.testing.assert_array_equal(v[:2], self.v[:2])
        distal = self.arm.t > .7
        np.testing.assert_array_equal(v[2:][distal], self.v[2:][distal])
        self.assertGreater(np.linalg.norm(v[-1]-self.v[-1]), .0001)

    def test_rigid_equivariance(self):
        rot = Rotation.from_rotvec([1., -.3, .55]).as_matrix()
        translate = np.array([.65, .09, -.4])
        a = self.a.copy()
        v = self.v.copy()
        self.fold.apply(v, self.p, a)
        q = self.v @ rot.T + translate
        self.fold.apply(q, self.p @ rot.T + translate, rot @ self.a)
        np.testing.assert_allclose(q, v @ rot.T + translate, atol=1.e-12)
        np.testing.assert_array_equal(a, self.a)

    def test_posterior_blend_has_no_step(self):
        from scipy.sparse import eye
        t = np.linspace(0, .5, 500)
        arm = SimpleNamespace(t=t, angle=np.full(len(t), 2.42/(2*np.pi)), sign=1)
        guard = (t >= .12).astype(float)[:, None]
        values = shoulder_border(arm, eye(len(t)), guard)[:, 0]
        self.assertEqual(values[0], 0.)
        self.assertEqual(values[-1], 1.)
        self.assertTrue(np.all(np.diff(values) >= 0))
        self.assertLess(np.diff(values).max(), .01)
