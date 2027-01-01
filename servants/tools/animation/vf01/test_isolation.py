"""Synthetic regression coverage for offline joint isolation."""

import unittest
from types import SimpleNamespace

import numpy as np
from scipy.spatial.transform import Rotation

from .isolation import JointStrip, expand_guard, neutral_joint
from .surface import Domain


def rot(axis, angle):
    return Rotation.from_euler(axis, angle).as_matrix()


class IsolationTest(unittest.TestCase):
    def test_control_preserves_moving_pivot_and_other_bones(self):
        rest = np.repeat(np.eye(4)[None], 3, axis=0)
        rest[0, :3, :3] = rot("y", 0.43)
        rest[2, :3, :3] = rot("x", 0.61)
        pose = rest.copy()
        parent = rot("z", 0.27)
        pose[0, :3, :3] = parent @ rest[0, :3, :3]
        pose[2, :3, :3] = parent @ rot("y", 0.83) @ rest[2, :3, :3]
        pose[:, :3, 3] = np.arange(9).reshape(3, 3)
        pivot = np.array([0.3, 3.0, -1.0, 1.0])
        saved = pose.copy()
        control = neutral_joint(pose, rest, 0, 2, pivot[:3])
        np.testing.assert_allclose(control[2] @ pivot, pose[2] @ pivot)
        np.testing.assert_array_equal(control[:2], pose[:2])
        np.testing.assert_array_equal(pose, saved)
        np.testing.assert_allclose(
            control[2, :3, :3], parent @ rest[2, :3, :3], atol=1e-14
        )
        with self.assertRaises(ValueError):
            neutral_joint(pose, rest, 0, 0, pivot[:3])

    def test_guard_is_topological(self):
        f = np.array([[0, 1, 2], [1, 2, 3], [3, 4, 5]])
        m = np.arange(7) == 0
        np.testing.assert_array_equal(expand_guard(f, m, 1), np.arange(7) < 3)
        np.testing.assert_array_equal(expand_guard(f, m, 2), np.arange(7) < 4)
        np.testing.assert_array_equal(m, np.arange(7) == 0)
        with self.assertRaises(ValueError):
            expand_guard(f, m, -1)
        with self.assertRaises(ValueError):
            expand_guard(f.astype(float), m, 2)

    def test_strip_follows_loaded_control(self):
        x, y = np.indices((6, 5)).reshape(2, -1)
        mesh = SimpleNamespace(
            world=np.column_stack((x, y, 0.02 * y * x)),
            faces=np.array(
                [
                    t
                    for a in np.flatnonzero((x < 5) & (y < 4))
                    for t in ((a, a + 5, a + 6), (a, a + 6, a + 1))
                ]
            ),
        )
        d = Domain(mesh, (x > 0) & (x < 5), (0.01, 4.0))
        mask = x[d.ids] == 5
        blend = x[d.ids] / 5

        def build(w):
            return JointStrip(d, mask, w, (0.25, 0.8), (0.1, 0.3))

        with self.assertRaises(ValueError):
            build(1 - blend)
        strip = build(blend)
        p = d.xyz.copy()
        p[p[:, 0] == 0, 2] += 1.0
        u = p.copy()

        def fit(r):
            return strip.solve(p, np.array([1.0, 1.0, 0.0]), r, 1, 2)

        np.testing.assert_array_equal(fit(np.eye(3)), p[d.valid])
        np.testing.assert_allclose(fit(rot("z", 1e-8)), p[d.valid], atol=1.0e-6)
        a = fit(rot("z", 0.12))
        self.assertGreater(np.max(abs(a - p[d.valid])), 0.1)
        np.testing.assert_array_equal(p, u)
        with self.assertRaises(ValueError):
            fit(-np.eye(3))
