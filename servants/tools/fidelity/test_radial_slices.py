import unittest
import numpy as np
from radial_slices import sample, envelope


def tube(n=64):
    angle = np.arange(n) * 2 * np.pi / n
    ring = np.column_stack((np.cos(angle), np.sin(angle), np.zeros(n)))
    i = np.arange(n)
    j = (i + 1) % n
    f = np.vstack((np.column_stack((i, j, i+n)), np.column_stack((i+n, j, j+n))))
    return np.vstack((ring, ring + [0, 0, 3])), f


class Measurements(unittest.TestCase):
    def test_circular_sections(self):
        v, f = tube()
        offsets = [0., 1., 2.]
        r, idx = sample(v, f, offsets, 64)
        np.testing.assert_allclose(r, 1.)
        self.assertTrue((idx >= 0).all())
        a, vol = envelope(r, offsets)
        np.testing.assert_allclose(a, np.pi)
        self.assertAlmostEqual(vol, np.pi * 2)

    def test_missing_sector_and_plane(self):
        v, f = tube()
        r, idx = sample(v, f[np.arange(len(f)) % 64 >= 12], [1., 3.], 64)
        self.assertTrue(np.isnan(r[0]).any())
        self.assertTrue((idx[-1] == -1).all())
        self.assertTrue(np.isnan(envelope(r, [1., 3.])[1]))

    def test_two_layers(self):
        v, f = tube()
        vv = np.vstack((v, v * [1.3, 1.3, 1]))
        r, idx = sample(vv, np.vstack((f, f + len(v))), [1., 2.], 64)
        np.testing.assert_allclose(r, 1.3)
        self.assertTrue((idx >= len(f)).all())
        with self.assertRaises(ValueError):
            envelope(r, [2, 1])


if __name__ == '__main__':
    unittest.main()
