"""Synthetic patch tests without the fitted character or its motion."""
import unittest
import numpy as np
from sleeve_chart import chart, cage, attached, sew


def tube():
    rings, n = 11, 35
    z,a = np.meshgrid(np.linspace(0,.25,rings),np.arange(n)*2*np.pi/n,indexing='ij')
    radius = .06+.02*np.sin(z*9.)
    v = np.stack((radius*np.cos(a),radius*np.sin(a),z),axis=2).reshape(-1,3)
    ids = np.arange(len(v)).reshape(rings,n)
    nxt = np.roll(ids,-1,axis=1)
    f = np.stack([ids[:-1],nxt[:-1],nxt[1:],ids[1:]],axis=2).reshape(-1,4)
    return v,np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]]),(ids[0],ids[-1])


class PanelTest(unittest.TestCase):
    def test_new_panel(self):
        v,f,rims = tube()
        uv,cells = chart(v,f,*rims)
        self.assertAlmostEqual(np.linalg.det(cells[:,1:]-cells[:,:1]).sum(),2.)
        patch = cage(v,f,rims,uv,cells,rows=16,columns=32)
        attach, faces, tex = attached(patch,uv)
        self.assertGreaterEqual(attach.data.min(),-1e-8)
        np.testing.assert_allclose(attach.sum(1),1.)
        rim_ids = np.concatenate(rims)
        np.testing.assert_allclose((attach@patch['v'])[rim_ids],v[rim_ids],atol=1e-10)
        exterior = np.vstack([np.c_[u,np.roll(u,1),np.full(len(u),len(v)+j)]
                              for j,u in enumerate(rims)])
        keep, shell, quads, joints = sew(exterior,[(patch,rim_ids)])
        # No vertex strictly inside the old panel was retained.
        self.assertEqual(len(keep),len(rim_ids)+2)
        self.assertGreater(len(quads),len(joints))
        tri = np.vstack([shell,quads[:,[0,1,2]],quads[:,[0,2,3]],joints])
        edges = np.sort(tri[:,[0,1,1,2,2,0]].reshape(-1,2),axis=1)
        self.assertTrue((np.unique(edges,axis=0,return_counts=True)[1]==2).all())

    def test_reject_nonmanifold(self):
        v,f,rims = tube()
        with self.assertRaises(ValueError):
            chart(v,np.vstack([f,f[2]]),*rims)


if __name__ == '__main__':
    unittest.main()
