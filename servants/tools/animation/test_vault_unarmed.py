"""Asset-free contract checks for the registered unarmed bake."""

import unittest
from types import SimpleNamespace
import numpy as np
from scipy.spatial.transform import Rotation
from vault_unarmed import bind


class UnarmedTest(unittest.TestCase):
    def setUp(self):
        self.axes = np.repeat(np.eye(3)[None], 76, 0)
        self.p = np.zeros((76, 3))
        self.p[:, 2] = 1.55
        for x, g in [(0.216, 14), (-0.216, 46)]:
            self.p[[g, g + 3, g + 5]] = [[x, 0, 1.48], [x, 0, 1.18], [x, 0.1, 0.9]]
        self.rest = np.array(
            [
                [0, 0, 1.68],
                [0, 0.09, 1.58],
                [0.08, 0, 1.505],
                [0.01, 0.02, 1.51],
                [0.3, 0, 1.35],
                [0, 0, 0.62],
            ]
        )
        self.rig = SimpleNamespace(
            A=self.axes,
            parent=np.zeros(76, dtype=int),
            local=self.axes,
            _forward=lambda delta, shift: (self.p[None], delta),
        )
        self.bake = bind(
            self.rig, self.p, self.rest, [1, 1, 1, 0, 0, 0], np.full(6, 110.0)
        )

    def test_idle(self):
        result = self.bake(
            "Vault", "free/Idle", self.p, self.axes, lambda p, a: self.rest
        )
        np.testing.assert_array_equal(result, self.rest)
        self.assertFalse(np.shares_memory(result, self.rest))

    def test_lift_with_neutral_neck_and_rollback(self):
        a, p, v = self.axes.copy(), self.p.copy(), self.rest.copy()
        a[14] = Rotation.from_euler("x", 120, degrees=True).as_matrix()
        p[[17, 19]] = (p[[17, 19]] - p[14]) @ a[14].T + p[14]
        v[4] = (v[4] - p[14]) @ a[14].T + p[14]
        old = bind(self.rig, self.p, self.rest, [1, 1, 1, 0, 0, 0],
                   np.full(6, 110.0), revision="R03")
        np.testing.assert_array_equal(old("Vault", None, p, a, lambda *_: v), v)
        after = self.bake("Vault", None, p, a, lambda *_: v)
        np.testing.assert_array_equal(after[[0, 1, 2, 3, 5]], v[[0, 1, 2, 3, 5]])
        self.assertGreater(np.linalg.norm(after[4] - v[4]), 0.001)

    def test_routes(self):
        for actor, key in [
            ("Jacket", "free/Walk"),
            ("Vault", "held/Walk"),
            ("Vault", "body/Unknown"),
        ]:
            with self.assertRaises(ValueError):
                self.bake(actor, key, self.p, self.axes, None)

    def test_fixed_carrier(self):
        a = self.axes.copy()
        a[8:12] = Rotation.from_euler(
            "z", [[10], [20], [30], [45]], degrees=True
        ).as_matrix()
        active = self.rest + np.array([0.01, 0.01, 0])
        calls = []

        def stack(p, b):
            calls.append(b)
            return active if b is a else self.rest

        out = self.bake("Vault", "free/Walk", self.p, a, stack)
        self.assertEqual(len(calls), 2)
        np.testing.assert_allclose(calls[1], self.axes)
        np.testing.assert_array_equal(out[[0, 1, 5]], active[[0, 1, 5]])
        np.testing.assert_array_equal(out[4], self.rest[4])
        self.assertFalse(np.array_equal(out[2:4], active[2:4]))
        self.assertFalse(np.array_equal(out[3], self.rest[3]))

    def test_bad_carrier(self):
        def wrong(delta, shift):
            p = self.p.copy()
            p[14, 0] += 0.01
            return p[None], delta

        self.rig._forward = wrong
        a = self.axes.copy()
        a[11] = Rotation.from_euler("x", 0.35).as_matrix()
        with self.assertRaisesRegex(ValueError, "unrelated"):
            self.bake("Vault", "free/Run", self.p, a, lambda p, b: self.rest)


class PrivatePagesTest(unittest.TestCase):
    def test_provisioning(self):
        from vault_pages import expected, provision

        rows = {k: [[0, 1, 1, 10, 10, 4, 8, 170] for _ in range(6)] for k in expected()}
        marker = "const vaultUnarmedBank=null;"
        self.assertEqual(153, len(rows))
        built = provision(marker, rows, [(20, 20)])
        self.assertNotIn(marker, built)
        with self.assertRaises(ValueError):
            provision(built, rows, [(20, 20)])
        with self.assertRaises(ValueError):
            provision(marker, rows, [(10, 10)])
        rows["unknown"] = rows.pop("0")
        with self.assertRaises(ValueError):
            provision(marker, rows, [(20, 20)])
