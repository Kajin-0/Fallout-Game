import unittest
import numpy as np
from contact_trace import bracket, support_step


class TestContact(unittest.TestCase):
    def test_rocker(self):
        a = np.array([[0, 2, 0], [1, 0, .02], [1, 5, -.03]])
        b = np.array([[3, 6, .004], [4, 4, 0], [5, 2, -.02]])
        self.assertEqual(support_step(a, b), (1, 5, 5))

    def test_liftoff(self):
        self.assertEqual(support_step([[1, 2, 0]], [[1, 2, .1]]), (0, None, None))

    def test_dimensions(self):
        with self.assertRaises(ValueError):
            support_step([[0, 0]], [[0, 0]])
        with self.assertRaises(ValueError):
            bracket(0, [0, np.nan], 1, 3)

    def test_ascending_descending(self):
        x = [1, 3, 5, 1]
        self.assertEqual(bracket(2, x, 0, 1), (0, 1, .5))
        self.assertEqual(bracket(2, x, 3, 1), (2, 3, .75))
        self.assertIsNone(bracket(2, x, 3, .2))

    def test_no_extrapolation(self):
        self.assertIsNone(bracket(4, [3, 3], 0, 2))
        self.assertEqual(bracket(3, [3, 3], 1, 1), (1, 1, 0))
