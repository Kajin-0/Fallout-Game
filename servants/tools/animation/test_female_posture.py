import unittest
import numpy as np
from female_posture import lateral, palm_axes, wrist


class Frames(unittest.TestCase):
    def test_rest_is_not_assumed_straight(self):
        frame = palm_axes([0, 0, -2], [0, 3, -1])
        np.testing.assert_allclose(wrist([0, 1, -1], frame), [45, -45, 0])
        np.testing.assert_allclose(wrist([-1, 0, -1], frame), [45, 0, -45])

    def test_actor_and_camera(self):
        a, b = [2, 1, 0], [0, 1, 0]
        rot = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1]])
        self.assertEqual(lateral(rot @ a + 5, rot @ b + 5, rot[:, 0]), 2)
        self.assertEqual(lateral(b, a, [3, 0, 0]), -2)
        f = palm_axes(a, b)
        np.testing.assert_allclose(wrist(rot @ b, rot @ f), wrist(b, f))

    def test_missing_and_degenerate(self):
        with self.assertRaises(ValueError):
            palm_axes([1, 0, 0], [2, 0, 0])
        with self.assertRaises(ValueError):
            wrist([0, 0, 0], np.eye(3))
        with self.assertRaises(ValueError):
            lateral([1, 2, np.nan], [0, 0, 0], [1, 0, 0])

    def test_matched_batch(self):
        f = palm_axes(np.eye(3), np.roll(np.eye(3), 1, axis=0))
        np.testing.assert_allclose(wrist(np.eye(3), f), np.zeros((3, 3)))
        with self.assertRaises(ValueError):
            wrist(np.eye(3), f * 1.1)

    def test_contact_overrides_action(self):
        from female_posture import hand_phase
        contacts = [False, True, True, False, False]
        self.assertEqual([hand_phase(contacts, i, 'Throw', True) for i in range(5)],
                         ['regrip', 'support', 'support', 'release', 'counterbalance'])
        self.assertEqual(hand_phase(contacts, 2, 'Throw', False), 'primary')
        self.assertEqual(hand_phase([False, False, True], 0, 'Raise', True), 'guard')

    def test_native_boundaries(self):
        from female_posture import angular_steps
        from scipy.spatial.transform import Rotation
        a = Rotation.from_euler('z', [[178], [-179], [-179]], degrees=True).as_matrix()
        np.testing.assert_allclose(angular_steps(a)[:, 2], [3, 0], atol=1e-8)
        np.testing.assert_allclose(angular_steps(a, True)[:, 2], [3, 0, -3], atol=1e-8)
        self.assertEqual(angular_steps(a[:1]).shape, (0, 3))
        with self.assertRaises(ValueError):
            angular_steps(-a)
