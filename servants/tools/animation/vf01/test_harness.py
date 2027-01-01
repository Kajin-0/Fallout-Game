import subprocess
from pathlib import Path
import tempfile
import unittest
import numpy as np
from .harness import (
    schedule,
    verify_flex,
    verify_keys,
    indices,
    project_drift,
    paired_metrics,
    motion_metrics,
    Crossings,
    digest,
    split_results,
)


def plan():
    pos = 0
    rows = []
    for prefix, count, length in [("S", 40, 48), ("C", 8, 72), ("H", 4, 72)]:
        for i in range(count):
            rows.append(
                dict(
                    id=f"{prefix}{i + 1:02}",
                    start=pos,
                    end=pos + length,
                    holdout=prefix == "H",
                    pilot=(i < 6 if prefix == "S" else prefix == "C" and i < 2),
                )
            )
            pos += length
    return dict(
        sweeps=rows[:40],
        compounds=rows[40:],
        fps=24,
        facings="NE E SE SW W NW".split(),
        pilot_order=[s["id"] for s in rows if s["pilot"]],
    )


class Checks(unittest.TestCase):
    def test_lock(self):
        p = plan()
        m = np.tile(np.eye(4), (2785, 1, 1, 1))
        pilot = m[:433].copy()
        locked = {
            s["id"]: digest(m[:73].tobytes()) for s in p["compounds"] if s["holdout"]
        }
        verify_flex(p, m, pilot, locked)
        r = split_results(p, {a["id"]: 0 for a in schedule(p)})
        self.assertEqual(list(map(len, r.values())), [40, 8, 4])
        for i in [1, 2497, 2784]:
            bad = m.copy()
            bad[i, 0, 0, 3] = 1
            with self.assertRaises(ValueError):
                verify_flex(p, bad, pilot, locked)
        p["sweeps"][1]["start"] += 1
        with self.assertRaises(ValueError):
            schedule(p)

    def test_timing(self):
        self.assertEqual(set(indices([30] * 7, 12)), set(range(7)))
        with self.assertRaises(ValueError):
            indices([1, -1])
        v = np.arange(4)[:, None]
        self.assertEqual(verify_keys([("a", i) for i in range(4)], v, {"a": v}), 4)
        with self.assertRaises(ValueError):
            verify_keys([("a", 0)], v[:1], {"a": v})

    def test_metrics(self):
        base = np.array([[0.0, 0, 0], [1, 0, 0], [0, 1, 0]])
        v = base.copy()
        v[1, 0] = 0.3
        result = paired_metrics(base, v, [[0, 1], [0, 2]], base)
        self.assertEqual(result["new_short"], 1)
        a, b = motion_metrics(np.stack((base, v, base)))
        np.testing.assert_allclose(a, [0, 0.7, 0.7])
        np.testing.assert_allclose(b, [0, 1.4, 0])
        drift = project_drift(base, np.eye(3)[None, :2], 2)
        np.testing.assert_array_equal(drift.ravel(), [0, 2, 2])

    def test_detection_only(self):
        vertices = np.array(
            [[0, 0, -1], [0, 0, 1], [0, 1, 1], [-1, -1, 0], [1, -1, 0], [0, 1, 0]],
            float,
        )
        with tempfile.TemporaryDirectory() as folder:
            lib = Path(folder) / "detector.so"
            subprocess.run(
                [
                    "g++",
                    "-std=c++17",
                    "-shared",
                    "-fPIC",
                    str(Path(__file__).with_name("crossings.cpp")),
                    "-o",
                    str(lib),
                ],
                check=True,
            )
            detector = Crossings(
                lib, vertices, [[0, 1, 2], [3, 4, 5]], [0, 0, 0, 1, 1, 1]
            )
            saved = vertices.copy()
            self.assertEqual(detector(vertices)[0, 1], 1)
            np.testing.assert_array_equal(vertices, saved)
            vertices[:3, 0] += 4
            self.assertEqual(detector(vertices).sum(), 0)

    def test_stance(self):
        from .harness import stance

        points = np.arange(6.0)[:, None] * [[1, 0, 0]]
        mask = [1, 1, 0, 1, 1, 1]
        cameras = np.eye(3)[None, :2]
        drift = stance(points, mask, cameras, 2)
        np.testing.assert_allclose(drift.ravel(), [0, 2, np.nan, 0, 2, 4])
        compensated = stance(points, mask, cameras, 2, -points)
        self.assertTrue(np.nanmax(compensated) == 0)

    def test_parent_and_transition(self):
        from .harness import relative_rotations, neighbours

        matrices = np.tile(np.eye(4), (2, 2, 1, 1))
        matrices[1, :, :2, :2] = [[0, -1], [1, 0]]
        r = relative_rotations(matrices, [None, 0], matrices[0])
        np.testing.assert_allclose(r[1, 1], np.eye(3))
        np.testing.assert_allclose(r[1, 0], matrices[1, 0, :3, :3])
        self.assertEqual(list(neighbours(2, 4, 1)), [1, 2, 3])
        self.assertEqual(list(neighbours(0, 4, 1)), [0, 1])
        with self.assertRaises(ValueError):
            neighbours(4, 4, 1)
