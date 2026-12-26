"""Synthetic unit fixtures for file hygiene, original rules and fixed cell addresses."""
from pathlib import Path
import tempfile
import unittest
import zipfile

import numpy as np

from grids import grid_pitch, rects, samples
from inventory import classify, read
from originals import rules

class SourceTests(unittest.TestCase):
    def test_spelling(self):
        for stem in ('Human_Male_Vault_13_LavStill_On_Back','Male_Human_Vault_13_LaVStill_On_Back'):
            self.assertEqual(classify(stem+'.png'), ('strip','Male_Human_Vault_13','LayStill_On_Back'))
        self.assertEqual(classify('Human_Male_Vault_13_Stand_Up_On-Chest.png')[2], 'Stand_Up_On_Chest')

    def test_path_guard(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            for member in ('/etc/other','characters/../escape','characters/C:/other','characters/escape\\nested'):
                with zipfile.ZipFile(root/'bad.zip','w') as z:z.writestr(member,b'bad')
                with self.assertRaises(ValueError):read(root/'bad.zip',root/'evidence')

    def test_grid(self):
        profile=np.tile(np.r_[np.zeros(7),np.ones(12),np.zeros(7)],13)
        self.assertEqual(grid_pitch(profile)[0][1],13)
        cells=list(rects([100,12,201,113],3,7))
        self.assertEqual(len(cells),21)
        self.assertEqual(sum((r-x)*(b-y) for x,y,r,b in cells),101*101)
        self.assertEqual(cells[0][:2],[100,12])
        self.assertEqual(cells[-1][2:],[201,113])

    def test_joint_rules(self):
        mask=np.zeros((50,80),'?')
        mask[30,:68]=True
        mask[3:31,35]=mask[3:31,67]=True
        self.assertEqual(rules(mask),[(0,3,36,31),(36,3,68,31)])

    def test_empty_and_repeat(self):
        pixels=np.zeros((8,30),'u1')
        pixels[1:5,2:5]=pixels[1:5,22:25]=91
        rec=samples(pixels,pixels!=0,(0,0,30,8),1,3)
        self.assertEqual(rec['blank'],[1])
        self.assertEqual(rec['exact_repeat'],[[2,0]])

if __name__=='__main__':unittest.main()
