"""Synthetic checks only. The private archive check lives in vf01.parity."""

import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
import numpy as np
from scipy.sparse import csr_matrix

from . import Frozen, configuration, verify_sources
from .p05 import ss, factor
from .r01 import Shoulder


class FrozenTests(unittest.TestCase):
    def test_integrity(self):
        verify_sources()
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "sidecar.json"
            file.write_text("{}")
            with self.assertRaises(ValueError):
                configuration(file)
            (Path(tmp) / "p05.py").write_text("raise RuntimeError")
            with self.assertRaises(ValueError):
                configuration(tmp)

    def test_actor(self):
        with self.assertRaises(ValueError):
            Frozen(SimpleNamespace(name="unregistered"), None)

    def test_operators(self):
        np.testing.assert_array_equal(ss(2, 0, np.arange(-1, 4)), [1, 1, 0.5, 0, 0])
        m = csr_matrix([[2.0, -1.0], [-1.0, 2.0]])
        np.testing.assert_allclose(factor(m).solve(np.array([1.0, 1.0])), [1.0, 1.0])

    def test_relaxation_and_boundary(self):
        # An isolated spring to an anchored endpoint, well away from blend edges.
        patch = SimpleNamespace(
            side="R",
            p=np.array([[1.0, 0.0, 1.0], [2.0, 0.0, 1.0]]),
            free=np.ones(2),
            J=np.array([0]),
            ids=np.arange(2),
            mass=np.ones(2),
            grad=csr_matrix([[0.0, 1.0]]),
            axis=np.array([0.0, 0.0, -1.0]),
            ch=0,
            u=1,
        )
        values = [
            0,
            1,
            0,
            1,
            2,
            1,
            0,
            1,
            0.01,
            1,
            1,
            0.01,
            1,
            10,
            20,
            1,
            0.5,
            1,
            0.01,
            0.5,
        ]
        labels = ["blend"] * 8 + [
            "sel",
            "K",
            "K",
            "blur",
            "fade",
            "power",
            "power",
            "error",
            "error",
            "error",
            "step",
            "raw",
        ]
        cfg = SimpleNamespace(
            **{
                f"r01_{name}_{i:02}": v
                for i, (name, v) in enumerate(zip(labels, values))
            }
        )
        stage = Shoulder(patch, cfg)
        v = np.array([[0.0, 0.0, 0.0], [0.25, 0.0, 0.0]])
        m = np.stack([np.eye(4)] * 2)
        stage.apply(m, v)
        np.testing.assert_array_equal(v[0], np.zeros(3))
        m[1, 1, 1] = m[1, 2, 2] = -1
        stage.apply(m, v)
        np.testing.assert_array_equal(v[1], [0.25, 0.0, 0.0])
        self.assertTrue(0.25 < np.linalg.norm(v[1] - v[0]) < 1.01)

    def test_order_and_copies(self):
        obj = object.__new__(Frozen)

        def stage(f):
            def apply(m, v):
                v[:] = f(v)
                return v

            return SimpleNamespace(apply=apply)

        obj.p05 = stage(lambda v: v + 1)
        obj.r01 = stage(lambda v: v * 2)
        base = np.ones((3, 3))
        a, b = obj.pair(None, base)
        for v, x in zip((base, a, b), (1, 2, 4)):
            np.testing.assert_array_equal(v, x)
