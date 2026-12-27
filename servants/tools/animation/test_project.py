"""Read-only acceptance checks, using actual archived actor data."""
import json
from pathlib import Path
import os
import unittest

import numpy as np

from body_motion import read_tracks, rigid_matrix
from project_rig import LockedRig
from rigid_source import check_rigid, fingerprint

NAMES = ['Vault','Combat','Metal','Leather','Jacket','Peasant','T51b']


class TestStrictTransform(unittest.TestCase):
    def test_invalid_placements_rejected_before_assembly(self):
        for M in (np.diag([1.,1.,1.00001,1.]), np.diag([-1.,1.,1.,1.]),
                  np.eye(3), np.full((4,4),np.nan)):
            with self.subTest(shape=M.shape), self.assertRaises(ValueError):
                check_rigid(M)


class TestActor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.masters = Path(os.environ['Q'])
        cls.prev = Path(os.environ['O'])/'prev'

    def setUp(self):
        self.q = LockedRig(self.masters,self.name)
        self.tracks = read_tracks(self.masters,self.name,self.prev)

    def test_partition_and_receipt(self):
        src=self.q.source
        self.assertFalse(src.v.flags.writeable)
        self.assertFalse(src.uv.flags.writeable)
        self.assertFalse(src.faces.flags.writeable)
        self.assertFalse(src.keep[src.body].any())
        self.assertTrue(src.keep[src.head].all())
        self.assertEqual(len(src.head)+len(src.body),len(src.v))
        self.assertEqual(len(self.q.w),len(src.body))
        self.assertEqual(len(self.q.v),len(src.body))
        self.assertTrue(np.array_equal(self.q.v,src.v[src.body]))
        self.assertEqual(fingerprint(src.v),src.meta['fingerprint']['v'])

    def test_pose_samples(self):
        q=self.q
        for label,i in [('free/Walk',3),('free/Run',6),('pistol/Idle',5),
                        ('pistol/High',4),('huntingRifle/Fire',2),
                        ('spear/Thrust',3),('body/Back',4)]:
            with self.subTest(key=label,i=i):
                pose,row=self.tracks[label][i]
                q.restore(label,i,pose,row)
                full=q.deform()
                placement=rigid_matrix(pose,q.neutral)[3]
                self.assertLess(q.source.audit(full,placement),1e-11)
                self.assertLess(q.source.audit(full.astype('f'),placement,True),5.e-7)
                self.assertTrue(np.array_equal(q.matrices(),pose))
        self.assertEqual(len(q.audit()['samples']),7)

    def test_unique_carries(self):
        self.assertFalse(any(k.startswith(('pistol223/','plasmaPistol/')) for k in self.tracks))
        self.assertEqual(len(self.tracks['spear/Run']),20)
        self.assertEqual(len(self.tracks['free/Run']),24)
        self.assertEqual(len(self.tracks['pistol/High']),9)
        self.assertEqual(len(self.tracks['pistol/Low']),7)
        self.assertEqual(len(self.tracks['pistol/Idle']),11)


def load_tests(loader, tests, pattern):
    suite = unittest.TestSuite()
    suite.addTests(loader.loadTestsFromTestCase(TestStrictTransform))
    for name in NAMES:
        cls = type('Test'+name, (TestActor,), {'name':name})
        suite.addTests(loader.loadTestsFromTestCase(cls))
    return suite


if __name__=='__main__':
    unittest.main()
