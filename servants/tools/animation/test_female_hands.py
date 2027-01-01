import unittest
from unittest.mock import patch

import numpy as np

from female_hands import articulate, register


class Hands(unittest.TestCase):
    def test_transport_and_mask(self):
        points = np.zeros((5, 3))
        palm = np.eye(4)
        palm[:3, 3] = 3
        ids = np.array([1, 2, 4])
        gain = np.array([0, .5, 1])
        local = np.ones((3, 3))
        articulate(points, ids, local, gain, palm)
        np.testing.assert_array_equal(points.sum(1), [0, 0, 6, 0, 12])
        for invalid in (ids[::-1], ids+1, ids*0):
            with self.assertRaises(ValueError):
                articulate(points, invalid, local, gain, palm)
        for bad in (np.nan, -1, 2):
            palm[1, 1] = bad
            with self.assertRaises(ValueError):
                articulate(points, ids, local, gain, palm)

    @patch('female_hands.decode', return_value='verified')
    def test_motion_only(self, decode):
        frames = [[]]
        digest = '1'*64
        previous = dict(weightDigest=digest, weightRevision='vf03-r02',
                        standard='vf01-p06-r05', source=[133, 61], frames=frames,
                        sha256='2'*64, order=[0], ending=True)
        prior = dict(body='3'*64, hair='4'*64, surface='5'*64, delta=digest, prop='6'*64)
        original = dict(key='pistol/Single', proof=[prior], frames=frames,
                        atlas=dict(sha256=previous['sha256']))
        row = dict(prior, body='7'*64, surface='8'*64, hands='a'*64, pose='9'*64)
        new = dict(original, proof=[row], atlas=dict(sha256='b'*64, size=[3, 3]))

        def add(source=previous, evidence=row):
            return register(source, original, new, None, [evidence], digest)

        take, page = add()
        self.assertEqual(page, 'verified')
        self.assertTrue(take['ending'])
        self.assertEqual(take['order'], [0])
        self.assertEqual(previous['sha256'], '2'*64)
        for field in row:
            with self.assertRaises(ValueError):
                add(evidence=dict(row, **{field: '0'*64}))
        for bad in (dict(source=[132, 61]), dict(source=[133, 60]), dict(unfinished=True), dict(weightDigest='')):
            with self.assertRaises(ValueError):
                add(dict(previous, **bad))
        for wrong in ('free/Walk', 'free/Throw', 'body/Back', 'hammer/Walk'):
            original['key'] = new['key'] = wrong
            with self.assertRaises(ValueError):
                add()
        original['key'] = new['key'] = 'free/Punch'
        prior.pop('prop')
        row.pop('prop')
        self.assertIn('vf04-free-Punch', add(dict(previous, source=[133, 8]))[0]['src'])
        prior['hair'] = 'c'*64
        with self.assertRaises(ValueError):
            add()

    def test_catalog_and_unchanged_routes(self):
        from copy import deepcopy
        from female_hands import SLOTS, verify_catalog
        self.assertEqual(len(SLOTS), 76)
        self.assertEqual(len(set(SLOTS.values())), 76)
        self.assertEqual(SLOTS['huntingRifle/Raise'], 74)
        self.assertNotIn('pistol/Run', SLOTS)
        self.assertNotIn('hammer/Walk', SLOTS)
        old = {key: dict(source=[133, block], frames=[[0]*6 for _ in range(8)])
               for key, block in SLOTS.items()}
        for key in list(SLOTS)[:17]+['free/Punch']:
            old[key]['frames'].append([0]*6)
        old['free/Throw'] = dict(event=4)
        new = deepcopy(old)
        verify_catalog(old, new)
        for key, field, bad in [('free/Punch', 'order', [2, 1]),
                                ('pistol/Idle', 'frames', [[0]*5]*8),
                                ('free/Throw', 'event', 3)]:
            new = deepcopy(old)
            new[key][field] = bad
            with self.assertRaises(ValueError):
                verify_catalog(old, new)
