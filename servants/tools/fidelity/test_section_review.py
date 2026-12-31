import unittest
import numpy as np
from section_review import axis_profile, rear_grid, sections


class ProfileTest(unittest.TestCase):
    def test_angles_and_offsets(self):
        h = np.repeat(np.arange(11), 5)
        d = 10 - abs(h - 5) + np.tile(np.arange(-2, 3), 11)
        rows = sections(h, d, range(12), .5, trim=0)
        self.assertEqual(len(rows), 11)
        values = axis_profile(rows, (0, 4), (6, 10), (5, 10), .1)
        np.testing.assert_allclose(values, [45, 45, -2, 0, 2, 0, 0], atol=1e-12)
        with self.assertRaises(ValueError):
            axis_profile(rows, (1, 2), (6, 10), (5, 10), .1)

    def test_occlusion_and_support(self):
        v = np.array([[0, 0, 0], [1, -1, 0], [0, -1, 1]])
        out = rear_grid(np.vstack((v, v - [0, 1, 0])),
                        [[0, 1, 2], [5, 4, 3], [0, 1, 1]], [.25, .75], [.25, .75], 0)
        np.testing.assert_allclose(out, [[1.5, 2], [2, np.nan]])


if __name__ == '__main__':
    unittest.main()
