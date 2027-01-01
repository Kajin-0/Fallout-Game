import unittest
import numpy as np
from gate_guides import Diagram


class LoftTest(unittest.TestCase):
    def test_seal_and_landmarks(self):
        m = Diagram()
        pts = np.array([[0.,0.,0.],[.1,0.,.16],[.2,.1,.3]])
        m.loft('pec',pts,[.04,.06,.01],[.02,.02,.01],[0,1,0])
        vertices, cells, colors = m.mesh()
        np.testing.assert_allclose(vertices[-2:], pts[[0,-1]])
        self.assertEqual(len(cells),len(colors))
        edges = cells[:,[0,1,1,2,2,0]].reshape(-1,2)
        _, counts = np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
        self.assertTrue((counts==2).all())
        self.assertTrue(np.isfinite(vertices).all())
