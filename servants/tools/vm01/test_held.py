"""Offline regression for the Vault club bake. Uses the animation tool paths."""
import unittest

import numpy as np
from melee_props import implement
from vault_review import held_implement


class TestClub(unittest.TestCase):
    def test_poses_share_the_rigid_class_model(self):
        vertices, faces, colors = implement('stick')
        origin = np.array([.08, -.12, .19])
        rotation = np.array([[0., 0., 1.], [1., 0., 0.], [0., 1., 0.]])
        socket = np.r_[origin, rotation.ravel()]
        for action in ('Idle', 'Walk', 'Equip', 'Unequip', 'Dodge', 'Slash'):
            with self.subTest(action=action):
                clip = 'stick/' + action
                self.assertIsNone(held_implement(clip, None))
                v, f, c = held_implement(clip, socket)
                np.testing.assert_allclose((v-origin) @ rotation, vertices, atol=1e-12)
                np.testing.assert_array_equal(f, faces)
                np.testing.assert_array_equal(c, colors)


if __name__ == '__main__':
    unittest.main()
