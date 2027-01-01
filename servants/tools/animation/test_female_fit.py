import unittest
import numpy as np

from female_fit import rigid_jacobian, step, triangulate
from female_audit import cameras


class TestRegistration(unittest.TestCase):
    def test_signed_views(self):
        p = cameras(27)
        x = np.array([-.5, .26, 1.3])
        q = p @ x
        q[1] = 0
        q[3] += 12
        y = triangulate(p, q, [1, 0, 1, 1, 1, 1], np.zeros(3), 1e-6, .01, 8)
        np.testing.assert_allclose(y, x, atol=.01)
        np.testing.assert_allclose(triangulate(p, q, np.zeros(6), x, 1, 1), x)
        with self.assertRaises(ValueError):
            triangulate(p, q, -np.ones(6), x, 1, 1)

    def test_rotation(self):
        v = np.arange(12).reshape(-1, 3)
        t = np.array([.14, -.2, .05])
        np.testing.assert_allclose(rigid_jacobian(v) @ t, np.cross(t, v))

    def test_step(self):
        a = np.array([[1., 0], [1., 0], [1., 0]])
        t = step(a, np.array([-1, -1, 1e4]), .01, .7)
        self.assertTrue(0 < t[0] < 1)
        self.assertEqual(t[1], 0)
        with self.assertRaises(ValueError):
            step(a, np.full(3, np.nan), 1, 1)


class TestMount(unittest.TestCase):
    def test_timing_and_mount(self):
        from unittest.mock import patch
        from female_fit import register
        digest = 'a'*64
        previous = dict(standard='vf01-p06-r05', weightDigest=digest, weightRevision='vf03-r02',
                        source=[133, 61], frames=[[]], sha256='2'*64)
        held = dict(delta=digest, prop='3'*64, flash=.1)
        old = dict(key='pistol/Single', proof=[held], frames=[[]], atlas={'sha256': '2'*64})
        row = dict(held, body='4'*64, hair='5'*64, surface='6'*64, pose='7'*64,
                   hands='8'*64, basis=np.eye(3).tolist(), muzzle=[0, 1, 0],
                   socket=[0, 0, 0], axis=[0, 1, 0], prop='9'*64)

        def test(x, check):
            new = dict(old, proof=[x], atlas=dict(sha256='b'*64, size=[8, 8]))
            return register(previous, old, new, None, [check], digest)
        with patch('vault_female.decode', return_value='verified'):
            self.assertEqual(test(row, row)[1], 'verified')
            for change in [dict(flash=0), dict(prop=None), dict(free_prop=True),
                           dict(axis=[1, 0, 0]), dict(basis=(-np.eye(3)).tolist())]:
                with self.assertRaises(ValueError):
                    test(dict(row, **change), dict(row, **change))
            with self.assertRaises(ValueError):
                test(row, dict(row, hair='0'*64))
