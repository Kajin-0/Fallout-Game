import unittest
import numpy as np
from female_tracks import direction, links, motion


class Tracks(unittest.TestCase):
    def test_counter_arc(self):
        u = [[1, 1], [2, 0], [3, 0]]
        v = [[0, 0], [0, 3], [0, -2]]
        a = direction(u, v, 1)
        self.assertTrue(np.isnan(a[0]))
        np.testing.assert_allclose(a[1:], [90, -90])

    def test_exposure(self):
        x = [[1, 0], [3, 0], [2, 0]]
        y = [[3, 0], [4, 0], [3, 0]]
        steps = list(motion(x, y, [1, .5, 0], 1, True))
        self.assertEqual([s[2] for s in steps], [.5, 0, 0])
        self.assertEqual(steps[0][3:], (1, 0))
        self.assertEqual(steps[2][:2], (2, 0))
        self.assertEqual(len(list(links([1, 1]))), 1)
        self.assertFalse(list(links([1], True)))

    def test_clock(self):
        with self.assertRaises(ValueError):
            list(motion([[0, 0]], [[1, 0], [2, 0]], [1], 1))
        for w in ([], [np.nan], [-1], [2]):
            with self.assertRaises(ValueError):
                list(links(w))

    def test_same_clocks(self):
        from female_tracks import peak
        self.assertEqual(peak([2, 4, 9, 4], [5, 3, 6, 1], [1, 1, 0, 1], 1),
                         ((1, 3), (0,)))
        self.assertEqual(peak([.1], [.1], [1], 1), ((), ()))

    def test_foreshortening(self):
        from female_tracks import segment
        a = [[0, 0], [0, 2]]
        b = [[0, 2], [0, 0]]
        e, t = segment(a, b, [1, .5], 1)
        self.assertEqual(abs(t), 180.)
        np.testing.assert_equal(e, [2., 2.])
        self.assertTrue(np.isnan(segment(a, b, [1, 0], 1)[1]))
        self.assertTrue(np.isnan(segment(a, b, [1, 1], 3)[1]))

    def test_registration(self):
        from unittest.mock import patch
        from female_tracks import register
        page = dict(sha256='new', src='art/test/issue-vf04-r01-sample.webp')
        with patch('female_fit.register', return_value=(page, 'baked')):
            entry, _ = register(dict(sha256='old'), {}, {}, None, [], 'delta')
            self.assertIn('/issue-vf04-r02-', entry['src'])
            with self.assertRaises(ValueError):
                register(dict(sha256='new'), {}, {}, None, [], 'delta')
