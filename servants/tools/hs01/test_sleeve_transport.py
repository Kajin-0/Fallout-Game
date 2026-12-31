"""Synthetic checks. Distances in metres."""
import unittest
from types import SimpleNamespace
import numpy as np
from scipy.spatial.transform import Rotation
from sleeve_transport import distal, lift, section_frame


class SleeveTest(unittest.TestCase):
    def setUp(self):
        basis = np.tile(np.eye(3),(76,1,1))
        basis[14] = Rotation.from_euler('x',-90,degrees=True).as_matrix()
        p = np.zeros((76,3))
        p[14,0] = .2
        self.rig = SimpleNamespace(A=basis, points=p)

    def test_limits(self):
        rig = self.rig
        self.assertEqual(lift(rig,14,rig.A),0.)
        angles = np.linspace(0,122,301)
        values = []
        for f in angles:
            a = rig.A.copy()
            a[14] = Rotation.from_euler("x",f-90,degrees=True).as_matrix()
            values.append(lift(rig,14,a))
        self.assertEqual(values[-1],1.)
        self.assertTrue(np.all(np.diff(values)>=0))
        self.assertLess(max(np.diff(values)),.01)
        r = Rotation.from_rotvec([2.,-1.,1.]).as_matrix()
        self.assertAlmostEqual(lift(rig,14,r@a),lift(rig,14,a))

    def test_seam(self):
        rig = self.rig
        a = rig.A.copy()
        a[14] = np.eye(3)
        points = rig.points[14]+np.array([[0.,0.,-.24],[0.,0.,-.30],[.15,.01,-.25]])
        v = points+.01
        expected = v.copy()
        distal(rig,14,points,v,rig.points,a)
        np.testing.assert_allclose(v[0],points[0],atol=1e-14)
        np.testing.assert_array_equal(v[1:],expected[1:])
        b = section_frame(rig,14)
        np.testing.assert_allclose(b.T @ b,np.eye(3),atol=1e-14)
        self.assertLess(b[0,2],0)


class SurfaceTest(unittest.TestCase):
    def test_fixed_material(self):
        from sleeve_sections import radial_samples
        v = np.array([[x,y,z] for x in [.050,.061] for y,z in [(0,-.08),(.3,-.08),(.15,.08)]])
        f = np.arange(6).reshape(-1,3)
        j,w,d,h = radial_samples(v,f,[.15],np.array([0.,np.pi]))
        self.assertEqual(h.tolist(),[[2,0]])
        np.testing.assert_allclose(d[0,0],.05)
        np.testing.assert_allclose(w[0,0] @ v[f[j[0,0]]],[.05,.15,0],atol=1e-12)
        self.assertTrue(np.isnan(d[0,1]))
