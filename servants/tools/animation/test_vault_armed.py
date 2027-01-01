"""Small synthetic controls. The protected body and action bank are private."""
import unittest
from types import SimpleNamespace

import numpy as np
from scipy.spatial.transform import Rotation
from vault_armed import register


class ArmFit(unittest.TestCase):
    def test_socket_closure(self):
        rest = np.zeros((76, 3))
        orientations = np.repeat(np.eye(3)[None], 76, axis=0)
        archived = np.repeat(np.eye(4)[None], 20, axis=0)
        for j, k, side in [(14, 5, 1), (46, 9, -1)]:
            rest[j] = [side * .18, 0, 0]
            rest[j+3] = [side * .18, 0, -.30]
            rest[j+6] = [side * .18, .05, -.59]
            archived[k+1, :3, 3] = [side * .18, .18, -.20]
            archived[k+2, :3, 3] = [side * .18, .56, -.21]

        def fk(delta, shift):
            posed = rest.copy()
            for j in (14, 46):
                for a, b in [(j-2, j), (j, j+3), (j+3, j+6)]:
                    posed[b] = posed[a]+delta[0, a]@(rest[b]-rest[a])
            return posed[None], delta

        def align(a, b):
            return Rotation.align_vectors(b, a)[0].as_matrix()

        rig = SimpleNamespace(A=orientations, local=orientations, _forward=fk,
                              parent=np.zeros(76, dtype=int))
        p, axes, _ = register(rig, rest, (rest, orientations, None), archived, align)
        for j, k in [(14, 5), (46, 9)]:
            np.testing.assert_allclose(p[j+6], archived[k+2, :3, 3], atol=1e-7)
            np.testing.assert_allclose(axes[j+6], orientations[j+6])
            for a, b in [(j-2, j), (j, j+3), (j+3, j+6)]:
                self.assertAlmostEqual(np.linalg.norm(rest[a]-rest[b]), np.linalg.norm(p[a]-p[b]))
