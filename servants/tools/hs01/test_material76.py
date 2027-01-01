"""Small synthetic checks for the 76-frame shoulder reconstruction."""
import unittest
import numpy as np
from kinematics import vecrot
from material76 import gradients, surface_distance
from skin76 import edges


class TransitionTests(unittest.TestCase):
    def setUp(self):
        self.v = np.array([[.0, .0, 0.], [.02, 0., 0.], [.02, .02, 0.],
                           [0., .02, 0.], [.01, .01, .005]])
        self.links = edges(np.array([[0,1,4],[1,2,4],[2,3,4],[3,0,4]]))

    def test_fold_distance(self):
        # Folded sheets separated by one micron must not exchange weights.
        v = np.vstack([self.v, self.v + [0.,0.,.000001]])
        links = np.vstack([self.links, self.links + len(self.v)])
        distances = surface_distance(v, links, np.arange(len(v)) == 0)
        self.assertTrue(np.isinf(distances[5:]).all())
        self.assertAlmostEqual(distances[1], .02)

    def test_rotation_and_translation(self):
        active = np.array([False, True, True, True, True])
        pin = np.full(len(active), .012)
        solve, lap, maps = gradients(self.v, self.links, active, pin)
        rot = vecrot(15, -35, 80)
        v = self.v @ rot.T + [1., 2., 4.]
        rigid = np.broadcast_to(rot, (len(v), 3, 3))
        rhs = sum(op @ rigid[:, :, k] for k, op in enumerate(maps))
        np.testing.assert_allclose(solve.solve(rhs - lap @ v), 0., atol=1e-11)
