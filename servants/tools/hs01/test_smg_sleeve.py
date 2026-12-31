"""Synthetic sleeve tests without any character, prop or texture inputs."""

import unittest
from types import SimpleNamespace

import numpy as np

from smg_sleeve import Upper, length


class Sleeve(unittest.TestCase):
    def setUp(self):
        rows, sides = 19, 12
        t, a = np.meshgrid(
            np.linspace(0, 1, rows), np.arange(sides) * 2 * np.pi / sides, indexing="ij"
        )
        v = np.stack(
            (-0.25 + 0.045 * np.cos(a), 0.045 * np.sin(a), 1.5 - 0.32 * t), -1
        ).reshape(-1, 3)
        f = []
        for i in range(rows - 1):
            for j in range(sides):
                k = i * sides + j
                n = i * sides + (j + 1) % sides
                f.extend([(k, n, k + sides), (n, n + sides, k + sides)])
        g = SimpleNamespace(
            points=np.zeros((76, 3)),
            A=np.repeat(np.eye(3)[None], 76, 0),
            parent=[-1] + [0] * 75,
        )
        g.points[46] = [-0.25, 0, 1.5]
        g.points[49] = [-0.25, 0, 1.18]
        w = np.zeros((len(v), 76))
        w[:, 46] = 1
        self.spec = SimpleNamespace(
            v=v,
            g=g,
            f=np.array(f),
            body=np.arange(len(v)),
            head=[0],
            shells=np.zeros(len(v)),
            skin=SimpleNamespace(w=w),
        )
        self.spec.shells[5] = 1
        self.spec.pairs = lambda *_: np.empty((0, 2), int)
        self.clear = (
            {"straddle_mm": 0, "nested": 0},
            {"bad": np.empty((0, 2), int)},
            np.zeros(0, bool),
        )
        self.spec.policy = SimpleNamespace(assess=lambda *_: self.clear)
        self.u = Upper(self.spec)
        self.bad = v.copy()
        self.bad[9 * sides : 10 * sides, 0] -= 0.083

    def deform(self):
        q = self.spec
        return self.u.correct(q, self.bad, q.g.points, q.g.A, None, self.clear)[0]

    def test_local(self):
        q = self.spec
        v = q.v.copy()
        delta = self.u.delta(v, q.g.A)
        np.testing.assert_allclose(delta, 0, atol=1e-10)
        fixed = np.ones(len(v), bool)
        fixed[self.u.index] = False
        self.assertTrue(fixed[0] and fixed[5])
        corrected = self.deform()
        self.assertLess(
            np.percentile(self.u.strain(corrected), 99),
            np.percentile(self.u.strain(self.bad), 99),
        )
        self.assertLessEqual(length(corrected - self.bad).max(), 0.05200001)
        np.testing.assert_array_equal(corrected[fixed], self.bad[fixed])
        np.testing.assert_array_equal(v, q.v)

    def test_veto(self):
        self.spec.pairs = lambda *_: np.array([[0, 1]])
        np.testing.assert_array_equal(self.deform(), self.bad)
        self.spec.pairs = lambda *_: np.empty((0, 2), int)
        self.spec.policy.assess = lambda *_: (
            self.clear[0],
            {"bad": np.array([[1, 3]])},
            np.array([True]),
        )
        np.testing.assert_array_equal(self.deform(), self.bad)


if __name__ == "__main__":
    unittest.main()
