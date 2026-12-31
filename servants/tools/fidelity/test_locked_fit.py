import unittest
import numpy as np

from locked_fit import close_chain, pivot_at, reachable_origin


class Contact(unittest.TestCase):
    def test_rigid_pivot(self):
        anchor = np.array([.1, .3, -.1])
        frame = np.eye(3)
        origin = np.array([.2, 0, 1.2])
        turn = np.array([[0., -1, 0], [1, 0, 0], [0, 0, 1]])
        x, g = pivot_at(origin, frame, anchor, turn, np.zeros(3))
        np.testing.assert_allclose(x + g @ anchor, origin + anchor)
        with self.assertRaises(ValueError):
            pivot_at(origin, frame, anchor, turn * 1.02, np.zeros(3))

    def test_release(self):
        x = reachable_origin(
            [1., 0., 0.], np.eye(3), np.zeros((2, 3)),
            [np.zeros(3), None], [(0, .5), (0, .2)]
        )
        np.testing.assert_allclose(x, [.5, 0, 0])

    def test_second_arm_rejection(self):
        pose = np.tile(np.eye(4), (20, 1, 1))
        pose[[6, 10], 1, 3] = .25
        pose[[7, 11], 1, 3] = .5
        original = pose.copy()
        with self.assertRaises(ValueError):
            close_chain(
                pose, [[.1, .4, 0], [1., 0, 0]],
                [[.2, 0, 0], [.1, 0, 0]], [np.eye(3)] * 2
            )
        np.testing.assert_array_equal(pose, original)
