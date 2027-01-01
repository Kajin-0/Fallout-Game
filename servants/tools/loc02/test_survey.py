"""Run with Python, NumPy and SciPy. No game files needed."""
import struct
from unittest import TestCase,main
import numpy as np

from survey import MEASURES,CELL,components,dist,search,path,corridor,exposure_bin,stroke_width,sight
from source import n,script_markers
from atlas import distributions


class Survey(TestCase):
    def test_orientation_and_edge(self):
        h=20100
        self.assertEqual(len(CELL[h]),6)
        for j in CELL[h]:
            self.assertIn(h,CELL[j])
            self.assertEqual(dist(h,j),1)
            self.assertLessEqual(abs(n.PY[j]-n.PY[h]),12)
        self.assertNotIn(200,CELL[199])
        self.assertFalse(set(CELL[0]) & {199,39999,-1})

    def test_paths(self):
        strip=n.vector([20100,20099,20098,20097,20096])
        self.assertEqual(len(list(components(n.H[strip]))),1)
        self.assertEqual(len(corridor(strip)),5)
        self.assertEqual(len(path(search(strip,[20100]),20096)),5)
        strip[20098]=False
        self.assertEqual(len(list(components(n.H[strip]))),2)
        self.assertNotIn(20096,search(strip,[20100]))
        self.assertFalse(search(strip,[20098]))

    def test_sight(self):
        h=20100
        self.assertTrue(np.all(sight(n.H>=0,n.vector([h]))==12))
        m=n.H>=0
        m[CELL[h][2]]=False
        self.assertEqual(sorted(sight(m,n.vector([h]))[0]),[0]+[12]*5)
        self.assertTrue(np.min(sight(m,n.vector([0])))==0)

    def test_width(self):
        street=np.zeros((100,100),bool)
        street[60:63,8:45]=True
        self.assertTrue(np.all(stroke_width(street)==3))
        self.assertTrue(np.all(stroke_width(street.T)==3))
        self.assertEqual(stroke_width(np.zeros_like(street)).size,0)

    def test_item_container_is_not_a_storage_vote(self):
        self.assertEqual(exposure_bin('desk','desk1',0,1),'staff')
        self.assertEqual(exposure_bin('locker','locker6',0,1),'stored')
        self.assertIsNone(exposure_bin('gravesite','grave1',0,1))
        self.assertIsNone(exposure_bin('well','sign31',2,5))
        self.assertEqual(exposure_bin('door','wdoor4',2,0),'door')

    def test_immediate_is_not_a_service(self):
        # Synthetic INT procedure. The first barter code is a constant.
        data=bytearray(70)
        struct.pack_into('>I',data,42,1)
        struct.pack_into('>I',data,62,70)
        data+=struct.pack('>HIH',0xc001,0x8129,0x80f6)
        self.assertEqual(script_markers(data),(1,{'hour':1}))
        with self.assertRaises((ValueError,struct.error)):
            script_markers(data[:-1])

    def test_median_is_per_foundation(self):
        rows=[]
        for k,f,v in [('a','fit',1),('a','fit',1),('b','fit',19),
                      ('c','reserve',90),('d','reserve',None)]:
            rows.append(dict(**dict.fromkeys(MEASURES,v),area='region',environment='terrain',ref=k,family=k,split=f))
        g={x[2]:x for x in distributions(rows) if x[3]=='core' and x[0]=='all'}
        self.assertEqual(g['fit'][12],10)
        self.assertEqual(g['reserve'][12],90)
        self.assertEqual(g['reserve'][5:9],(2,1,2,1))


if __name__=='__main__':
    main()
