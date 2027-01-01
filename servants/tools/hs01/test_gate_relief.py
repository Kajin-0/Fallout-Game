import unittest
import numpy as np
from gate_guides import lower
from gate_relief import Diffusion, leg_delta


class LowerBodyTest(unittest.TestCase):
    def test_support_is_equivariant(self):
        h = np.array([.05, .01, .92])
        m = np.array([.05, .1, .51])
        b = np.array([.05, 0., .10])
        support = np.array([h,m,b])
        x = np.array([[.02, .134, .50],[.08, .10, .54],[.05, .13, 0.]])
        np.testing.assert_allclose(leg_delta(x,x,h,m,b,np.eye(3),support),0,atol=1e-12)
        p = np.array([[.05,.0,.38],[.05,.35,.47],[.05,.31,.08]])
        turn = np.array([[0.,0.,1.],[0.,1.,0.],[-1.,0.,0.]])
        q = leg_delta(x,x,*p,np.eye(3),support)
        y = leg_delta(x@turn.T+2,x,*(p@turn.T+2),turn,support)
        np.testing.assert_allclose(y,q@turn.T,atol=1e-12)
        np.testing.assert_allclose(q[2]+x[2],p[2]+x[2]-b)

    def test_fold_has_fixed_border(self):
        x = np.array([[0.,0.,0.],[1.,0.,0.],[0.,1.,0.],[.25,.25,.3]])
        a = np.array([False,False,False,True])
        s = Diffusion(x,np.array([[0,1,3],[1,2,3],[2,0,3]]),.31,a)
        self.assertEqual(s.ids.tolist(),[3])
        delta = s.displacements(x,.4)
        self.assertLess(delta[0,2],0)
        np.testing.assert_allclose(delta,s.displacements(x+3,.4),atol=1.e-12)

    def test_illustration_closed_and_attached(self):
        p = np.zeros((76,3))
        for i in range(1,8):
            p[i,2] = .9+i*.07
        for sign,g in [(1,37),(-1,69)]:
            p[[g,g+3,g+5,g+6]] = [[sign*.1,0,.96],[sign*.16,.08,.5],
                                    [sign*.18,0,.10],[sign*.2,.08,.04]]
        a,f,c = lower(p,p,np.tile(np.eye(3),(76,1,1)))
        self.assertEqual(len(f),len(c))
        self.assertTrue(np.isfinite(a).all())
        for j in [37,40,42,43,69,72,74,75]:
            self.assertLess(np.linalg.norm(a-p[j],axis=1).min(),1.e-10)
        edges = f[:,[0,1,1,2,2,0]].reshape(-1,2)
        _, n = np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
        self.assertTrue((n==2).all())

    def test_toe_support(self):
        from gate_relief import rocker, toe_box
        from scipy.spatial.transform import Rotation
        r = np.array([0.,.08,.03])
        v = np.array([[0.,.16,.02],[0.,.08,.03],[0.,-.08,0.]])
        points = []
        for beta in (-70., -71., -73.):
            foot, toe = Rotation.from_euler('x',[[beta],[rocker(beta)]],degrees=True).as_matrix()
            d = toe_box(v,r,foot,toe)
            np.testing.assert_allclose(d[1:],0.,atol=1.e-14)
            points.append(foot@(v[0]-r)+d[0])
        np.testing.assert_allclose(points,np.tile(points[0],(3,1)),atol=1.e-12)
        self.assertEqual(rocker(-50.),-50.)
