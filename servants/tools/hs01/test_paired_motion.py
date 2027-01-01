import unittest
import numpy as np
from paired_motion import shared_center, around, hinge_direction, joint_residual


class Tests(unittest.TestCase):
    def test_center(self):
        a = np.array([.13, -.11, .36])
        turns = np.array([around(ax, 43) for ax in np.eye(3)])
        off = np.array([.4, .2, -.3])
        child = np.concatenate((turns, (off+a-turns@a)[:, :, None]), axis=2)
        parent = np.tile(np.column_stack((np.eye(3), off))[None], (3, 1, 1))
        track, residual, _ = shared_center(child, parent)
        np.testing.assert_allclose(track, np.tile(a+off, (3, 1)))
        self.assertLess(residual, 1.e-12)

    def test_no_unique_center(self):
        z = np.zeros((2, 3, 4))
        with self.assertRaises(ValueError):
            shared_center(z, z)

    def test_hinge(self):
        y = hinge_direction(np.array([0., 0., -2.]), np.array([0., 5., -1.]), 90.)
        np.testing.assert_allclose(y, [0, 1, 0], atol=1.e-10)

    def test_offset(self):
        p = np.array([[0., 0., 0.], [0., 2., 0.]])
        a = np.array([around([0, 0, 1], 90), np.eye(3)])
        e, l = joint_residual(p, a, np.array([-1, 0]), np.array([[2., 0., 0.]]))
        self.assertLess(max(e, l), 1.e-12)
