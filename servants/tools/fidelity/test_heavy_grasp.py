"""Regression fixtures for offline heavy hand controls. No private takes needed."""

from types import SimpleNamespace
import unittest
from unittest.mock import patch

import hands
import numpy as np
from heavy_grasp import GripStudy, ShellRig, arm, section


class BendTests(unittest.TestCase):
    def setUp(self):
        self.pose = np.tile(np.eye(4), (20, 1, 1))

    def test_both_arms_preserve_lengths_and_follow_bend_pole(self):
        for j, sign in [(5, 1), (9, -1)]:
            m = self.pose.copy()
            m[j + 1, 0, 3] = sign * 3
            m[j + 2, 0, 3] = sign * 7
            wrist = np.array([0, 5.0, 0])
            mid = arm(m, j, wrist, np.array([sign, 0, 0]), np.eye(3))
            self.assertGreater(sign * mid[0], 0)
            np.testing.assert_allclose(np.linalg.norm(mid), 3)
            np.testing.assert_allclose(np.linalg.norm(mid - wrist), 4)
            np.testing.assert_allclose(m[j + 2, :3, 3], wrist)
            np.testing.assert_allclose(np.linalg.det(m), 1)
            np.testing.assert_array_equal(
                np.delete(m, [j, j + 1, j + 2], 0),
                np.delete(self.pose, [j, j + 1, j + 2], 0),
            )

    def test_unreachable_and_ambiguous_targets(self):
        m = self.pose
        m[6, 0, 3] = 1
        m[7, 0, 3] = 2
        for wrist in [(0, 3, 0), (0, 0, 0), (1, 0, 0)]:
            with self.assertRaises(ValueError):
                arm(m, 5, np.array(wrist), np.array([1, 0, 0]), np.eye(3))

    def test_sweep(self):
        line = np.array([[0, 0, 0], [0, 1, 0], [0, 2, 0]], float)
        shape = section(line, [(2, 3)] * 3, [1, 0, 0], 8).reshape(3, 8, 3)
        np.testing.assert_allclose(shape.mean(axis=1), line, atol=1e-10)
        with self.assertRaises(ValueError):
            section(line, [(0, 2)] * 3, [1, 0, 0], 8)


class GripTests(unittest.TestCase):
    def setUp(self):
        self.q = GripStudy.__new__(GripStudy)
        q = self.q
        q.name = "Vault"
        q.shapes = {5: "trigger", 9: "wrap"}
        q.frames = {5: np.eye(3), 9: np.eye(3)}
        q.p = np.zeros((20, 3))
        q.prop = ("heavy", np.array([1.0, 2.0, 3.0]), np.eye(3))
        q.p[7] = q.prop[1]
        self.hand = np.zeros_like(hands.geometry(q.name, 1, "trigger")[0])

    def apply(self, key, **row):
        with patch.object(ShellRig, "restore"):
            self.q.restore(key, 0, None, row)

    def test_release_and_other_controls_keep_original_geometry(self):
        q = self.q
        self.apply("heavy/Idle", grasp=[self.hand, None])
        self.assertIs(hands.posed(q, 5), q.held[5])
        vanilla = SimpleNamespace(name=q.name, shapes=q.shapes, frames=q.frames, p=q.p)
        np.testing.assert_array_equal(hands.posed(q, 9)[0], hands.posed(vanilla, 9)[0])
        self.apply("free/Idle")
        self.assertFalse(q.held)
        np.testing.assert_array_equal(hands.posed(q, 5)[0], hands.posed(vanilla, 5)[0])

    def test_reject_wrong_scope_detached_and_malformed_surfaces(self):
        with self.assertRaises(ValueError):
            self.apply("pistol/Idle", grasp=[self.hand, None])
        for invalid in [self.hand + 1, self.hand[:-1], self.hand + np.nan]:
            with self.assertRaises(ValueError):
                self.apply("heavy/Idle", grasp=[invalid, None])
        self.q.prop = None
        with self.assertRaises(ValueError):
            self.apply("heavy/Idle", grasp=[self.hand, None])


if __name__ == "__main__":
    unittest.main()
