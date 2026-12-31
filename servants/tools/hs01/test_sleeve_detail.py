"""Weld, chart and axial section checks on synthetic examples."""
import unittest
import numpy as np
from sleeve_chart import chart, cage, attached
from sleeve_detail import coating
from sleeve_sections import contours
from test_sleeve_chart import tube


class DetailTest(unittest.TestCase):
    def test_chart_union(self):
        v,f,rims = tube()
        x,base = chart(v,f,*rims)
        ctrl = cage(v,f,rims,x,base,rows=15,columns=34)
        _,tri,domain = attached(ctrl,x)
        uv = v[f,:2]+np.arange(len(f))[:,None,None]
        face,tex,owner,src,shell = coating(x,base,f,uv,ctrl['v'],tri,domain)
        projected = src@v
        np.testing.assert_allclose(src.sum(1),1.)
        np.testing.assert_allclose(shell.sum(1),1.)
        np.testing.assert_allclose(tex,projected[face,:2]+owner[:,None,None],atol=1.e-9)
        np.testing.assert_allclose(projected[:len(v)],v,atol=1.e-10)
        ed = np.sort(face[:,[0,1,1,2,2,0]].reshape(-1,2),axis=1)
        deg = np.unique(ed,axis=0,return_counts=True)[1]
        self.assertEqual((deg==1).sum(),len(np.concatenate(rims)))
        self.assertEqual(deg.max(),2)
        # Tessellation inside either chart must preserve that chart's area.
        def area(xyz,h):
            a,b,c = xyz[h].transpose(1,0,2)
            return np.linalg.norm(np.cross(b-a,c-a),axis=1).sum()*.5
        self.assertAlmostEqual(area(v,f),area(projected,face))
        self.assertAlmostEqual(area(ctrl['v'],tri),area(shell@ctrl['v'],face))

    def test_slice(self):
        v,f,_ = tube()
        full = contours(v,f,.125,.10)
        self.assertEqual(len(full),1)
        self.assertAlmostEqual(full[0][0],(.06+.02*np.sin(.125*9))**2*35*np.sin(2*np.pi/35)/2)
        self.assertFalse(contours(v,f[:-50],.235,.10))
        self.assertFalse(contours(v,f,.125,.07))
        self.assertFalse(contours(v+[1,0,0],f,.125,1.5))


if __name__=='__main__':
    unittest.main()
