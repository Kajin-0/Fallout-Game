import unittest
from types import SimpleNamespace

import numpy as np

from female_weights import patch, fingerprint, skin_copy


class Derivative(unittest.TestCase):
    def setUp(self):
        self.original = np.eye(4, dtype='f')
        self.original.flags.writeable = False
        self.params = dict(indices=np.array([0, 2]), before=self.original[[0, 2]],
                           after=np.array([[.2,.8,0,0], [0,.4,.6,0]], dtype='f'),
                           columns=[0,1,2], allowed=np.array([True,False,True,False]),
                           source=fingerprint(self.original))

    def test_independent_skin_and_exact_undo(self):
        edited = patch(self.original, **self.params)
        self.assertFalse(edited.flags.writeable)
        self.assertTrue(np.array_equal(edited[[1,3]], self.original[[1,3]]))
        restored = patch(edited, **self.params, reverse=True)
        self.assertEqual(restored.tobytes(), self.original.tobytes())
        q = SimpleNamespace(name='VaultFemale', weights=self.original,
                            keep=np.array([False,False,False,True]), body=np.arange(3),
                            assert_intact=lambda: None)
        other = skin_copy(q, edited)
        np.testing.assert_array_equal(other.w.toarray(), edited[:3])
        self.assertFalse(hasattr(q, 'w'))
        q.keep[2] = True
        with self.assertRaises(ValueError):
            skin_copy(q, edited)

    def test_reject_untrusted_edits(self):
        for change in [dict(indices=np.array([0,0])), dict(indices=np.array([0,-1])),
                       dict(columns=[0,0,2]), dict(indices=np.array([0,1])),
                       dict(source=''), dict(after=self.params['before'])]:
            with self.assertRaises(ValueError):
                patch(self.original, **dict(self.params, **change))
        for row in [[.5,0,0,0], [0,.9,0,.1], [np.nan,0,0,0], [1,-.1,.1,0]]:
            bad = self.params['after'].copy()
            bad[0] = row
            with self.assertRaises(ValueError):
                patch(self.original, **dict(self.params, after=bad))


class Register(unittest.TestCase):
    def test_independent_evidence(self):
        from unittest.mock import patch as fake
        from female_weights import register
        key = 'pistol/Walk'
        frames = [[]]
        old = dict(key=key, frames=frames, atlas=dict(sha256='9'*64))
        previous = dict(standard='vf01-p06-r05', source=[133,55], frames=frames,
                        sha256='9'*64, order=[0], ending=True)
        proof = dict(pose='1'*64, surface='2'*64, body='3'*64, hair='4'*64, prop='5'*64)
        old['proof'] = [proof]
        row = dict(proof, body='6'*64, surface='7'*64, delta='8'*64)
        new = dict(old, proof=[row], atlas=dict(sha256='e'*64, size=[3,3]))
        def add(take=previous, check=row):
            return register(take, old, new, None, [check], row['delta'])
        with fake('vault_female.decode', return_value='test'):
            take, _ = add()
            self.assertEqual(take['order'], [0])
            self.assertTrue(take['ending'])
            for bad in [dict(previous, unfinished=True),dict(previous, source=[132,55])]:
                with self.assertRaises(ValueError):
                    add(bad)
            for field in ('pose','delta','body','hair','prop'):
                with self.assertRaises(ValueError):
                    add(check=dict(row, **{field:'0'*64}))
            row['pose'] = 'b'*64
            with self.assertRaisesRegex(ValueError, 'Changed motion'):
                add()
