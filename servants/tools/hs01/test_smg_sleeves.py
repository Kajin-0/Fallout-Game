"""Synthetic checks for the bilateral, source-registered sleeve study."""

import unittest
from types import SimpleNamespace as NS

import numpy as np
from scipy.sparse import csr_matrix
from scipy.spatial.transform import Rotation

from smg_adapter import register
from smg_sleeves import Sleeves, rotations, split
from smg_strain import Tension


def synthetic():
    z, t = np.meshgrid(
        np.linspace(0.90, 1.55, 42), np.arange(14) * np.pi / 7, indexing="ij"
    )
    r = np.stack([0.27 + 0.04 * np.cos(t), -0.05 + 0.04 * np.sin(t), z], -1).reshape(
        -1, 3
    )
    n = len(r)
    v = np.vstack([r, r * [-1, 1, 1], r])
    faces = []
    for i in range(n - 14):
        j = i + 1 if i % 14 != 13 else i - 13
        for offset in [0, n]:
            faces.extend(
                [
                    [i + offset, j + offset, i + 14 + offset],
                    [i + 14 + offset, j + offset, j + 14 + offset],
                ]
            )
    p = np.zeros((76, 3))
    mask = np.zeros((len(v), 76))
    for u, sign, first in [(14, 1, 0), (46, -1, n)]:
        p[[u, u + 3, u + 6]] = [[sign * 0.27, -0.05, h] for h in [1.49, 1.19, 0.94]]
        mask[first : first + n, u] = 1
    mask[2 * n :, 0] = 1
    rest = NS(
        points=p, A=np.repeat(np.eye(3)[None], 76, axis=0), parent=[-1] + [0] * 75
    )
    return NS(
        v=v,
        body=np.arange(len(v)),
        shells=np.zeros(len(v)),
        head=np.arange(n * 2, 3 * n),
        f=np.array(faces),
        name="Combat",
        g=rest,
        skin=NS(w=csr_matrix(mask)),
    )


class Arms(unittest.TestCase):
    def test_split(self):
        a = split(np.linspace(-1, 2, 72), [0.14, 0.53, 0.85])
        np.testing.assert_allclose(a.sum(1), 1)
        self.assertTrue((a >= 0).all())

    def test_quaternion_branch(self):
        g = synthetic().g
        a = Rotation.from_euler("x", [[179]] + [[-179]] * 75, degrees=True).as_matrix()
        r = rotations(a, g)
        self.assertTrue((r @ r[0] > 0.999).all())

    def test_ownership(self):
        q = synthetic()
        op = Sleeves(q)
        self.assertFalse(len(np.intersect1d(q.head, op.index)))
        for ix, field, matrix, _, k, *_ in op.fields:
            self.assertGreater(len(ix), 100)
            np.testing.assert_allclose(matrix.sum(1), 1)
            self.assertTrue((matrix.data >= -1e-12).all())
            self.assertTrue(
                ((matrix.indices >= k - 1) & (matrix.indices <= k + 6)).all()
            )
            self.assertTrue((q.v[ix, 0] * (1 if k == 14 else -1) > 0).all())
        np.testing.assert_allclose(op.delta(q.v, q.g.points, q.g.A), 0, atol=1e-10)

    def test_strain_relief(self):
        q = synthetic()
        op = Sleeves(q)
        solver = Tension(op)
        np.testing.assert_allclose(solver.propose(q.v), 0, atol=1.0e-10)
        v = q.v.copy()
        v[op.index, 2] += 0.012 * np.sin(55 * v[op.index, 2])
        goal = v.copy()
        goal[op.index] += solver.propose(v)
        err = lambda x: np.mean(
            abs(np.linalg.norm(x[solver.i] - x[solver.j], axis=1) - solver.length)
        )
        self.assertLess(err(goal), err(v))
        np.testing.assert_array_equal(goal[q.head], q.v[q.head])

    def test_reject_contact(self):
        q = synthetic()
        op = Sleeves(q)
        clean = (
            {"straddle_mm": 0, "nested": 0},
            {"bad": np.empty((0, 2), int)},
            np.empty(0, bool),
        )
        q.policy = NS(
            assess=lambda *args: clean, gate=NS(key=lambda t: t[:, 0] * 9999 + t[:, 1])
        )
        q.pairs = lambda *args: np.array([[0, 1]])
        result = op.fit(q.v, q.g.points, q.g.A, object(), clean)
        self.assertEqual(result.attempts, 10)
        value, audit, n = Tension(op).fit(q.v, q.g.points, q.g.A, object(), clean)
        self.assertEqual(n, 5)
        self.assertIs(audit, clean)
        np.testing.assert_array_equal(value, q.v)
        np.testing.assert_array_equal(result.v, q.v)

    def test_source_guard(self):
        q = synthetic()
        q.q = NS(v=q.v, zero=0, w=np.zeros((1, 20)), faces=q.f, neutral=q.g.A)
        z = {
            "arm_body_ids": np.arange(3),
            "arm_full_ids": np.arange(3),
            "arm_candidate_body": q.v,
            "zero": 0,
            "body": q.body,
            "native_body": q.v,
            "weights": q.q.w,
            "faces": q.f,
            "bind": q.g.A,
        }
        with self.assertRaisesRegex(ValueError, "outside arm"):
            register(q, z, None)
        with self.assertRaisesRegex(ValueError, "unregistered"):
            register(q, {**z, "body": q.body[::-1]}, None)


if __name__ == "__main__":
    unittest.main()
