import unittest
import numpy as np
from PIL import Image
from female_audit import cameras, contact_drift, mask, landmarks, overlap


class Audit(unittest.TestCase):
    def test_cardinal_signs(self):
        p = cameras(22.5)
        np.testing.assert_allclose(p @ p.transpose(0, 2, 1), np.tile(np.eye(2), (6, 1, 1)), atol=1e-12)
        x, y = (p @ [0, 1, 0]).T
        np.testing.assert_allclose(x, [.5, 1, .5, -.5, -1, -.5])
        self.assertLess(y[0], 0)
        self.assertGreater(y[3], 0)

    def test_origin_is_not_centred(self):
        im = Image.new('RGBA', (6, 10), 'white')
        a, b = [mask(im, 1, 1, (x, 0)) for x in (-3, 3)]
        self.assertEqual(overlap(a, b), 0)
        self.assertEqual(overlap(mask(im, 1, 1), mask(im.resize((12, 20)), 2, 1)), 1)
        np.testing.assert_allclose(landmarks(a)-landmarks(b), np.tile([6, 0], (10, 1)))

    def test_world_contact(self):
        a = np.array([[0, 0], [1, 0], [2, 0]])
        np.testing.assert_equal(contact_drift(-a, a, 10), [0, 0, 0])
        self.assertRaises(ValueError, contact_drift, a[:1], a, 10)


class OrientationTests(unittest.TestCase):
    def test_wrap_and_twist(self):
        from female_audit import orientation_step
        def yaw(angle):
            c, s = np.cos(np.radians(angle)), np.sin(np.radians(angle))
            return [[c, -s, 0], [s, c, 0], [0, 0, 1]]
        np.testing.assert_allclose(orientation_step([yaw(179), yaw(0)], [yaw(-179), yaw(173)]),
                                   [2, 173], atol=1e-6)
        for bad in [np.diag([1, 1, -1]), np.eye(3)*1.01, np.ones((2, 2)), np.eye(3)*np.nan]:
            with self.assertRaises(ValueError):
                orientation_step(bad, np.eye(3))
