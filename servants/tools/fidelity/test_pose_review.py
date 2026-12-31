import unittest

import numpy as np
from pose_review import arc, length_errors, shift_sections, swivel, turn_chain


class TestPose(unittest.TestCase):
    def setUp(self):
        self.m = np.tile(np.eye(4), (4, 1, 1))
        self.m[:, :3, 3] = [[1, 0, 0], [1, 1, 0], [2, 2, 0], [1, 3, 0]]

    def test_swivel(self):
        updated = swivel(self.m, 1, 47)
        np.testing.assert_array_equal(updated[[0, 3]], self.m[[0, 3]])
        self.assertGreater(updated[2, 2, 3]**2, .1)
        np.testing.assert_allclose(length_errors(self.m, updated, [-1, 0, 1, 2]), 0, atol=1e-12)
        np.testing.assert_allclose(swivel(updated, 1, -47), self.m, atol=1e-12)

    def test_rotation(self):
        a, b, c = np.eye(3)
        np.testing.assert_allclose(arc(a, b) @ a, b, atol=1e-12)
        q = turn_chain(self.m, [1, 2, 3], c, 90)
        np.testing.assert_allclose(q[3, :3, 3], [-1, 1, 0], atol=1e-12)
        with self.assertRaises(ValueError):
            arc(a, -a)
        with self.assertRaises(ValueError):
            turn_chain(q, [1, 1], c, 20)

    def test_rigid_section(self):
        v = self.m[:, :3, 3]
        w = shift_sections(v, [0, .3, 1, 1], [.03, 0, -.02])
        np.testing.assert_array_equal(v[0], w[0])
        np.testing.assert_allclose(w[3]-w[2], v[3]-v[2])
        with self.assertRaises(ValueError):
            shift_sections(v, [1, 0, 1, 2], [0, 0, 1])

    def test_motion_grid(self):
        from pose_review import validate_motion_grid

        a = dict(model='sample', version='a', pose='idle',
                 sample='key', muzzle_error_mm='')
        b = dict(a, pose='aim', sample='mid', muzzle_error_mm='0')
        args = (['sample'], ['a'], ['idle'], ['aim'], {'aim'})
        validate_motion_grid([b, a], *args)
        for records in ([b], [a, b, b], [a, dict(b, sample='key')],
                        [a, dict(b, model='unexpected')], [a, dict(b, muzzle_error_mm='')],
                        [a, dict(b, muzzle_error_mm='nan')]):
            with self.assertRaises(ValueError):
                validate_motion_grid(records, *args)
