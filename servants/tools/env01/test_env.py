import os
import struct
import unittest
from pathlib import Path

import numpy as np

import native as n


class Geometry(unittest.TestCase):
    def test_hex(self):
        idx = 20100
        near = n.H[n.grow(n.vector([idx]))]
        self.assertEqual(set(near - idx), {-1, 0, 1, 199, 200, 201, -200})
        self.assertTrue(
            np.allclose(np.linalg.norm(n.XY[near[near != idx]] - n.XY[idx], axis=1), 1)
        )
        for i in n.H:
            self.assertEqual(
                n.pin(i),
                (411 + (n.PX[i] - 16) * 84 // 32, 3584 + (n.PY[i] - 8) * 32 // 12),
            )

    def test_floor_inverse(self):
        for t in (0, 5025, 9999):
            self.assertEqual(tuple(n.UV[t]), n.square(t))
        self.assertEqual(tuple(np.bincount(n.TILE)[5050:5053]), (4, 4, 4))
        self.assertTrue(np.any(n.TILE != n.X // 2 + 100 * (n.Y // 2)))

    def test_barrier(self):
        inner = n.grow(n.vector([20100]), 8)
        area, method = n.boundary(n.grow(inner) & ~inner, 20100)
        self.assertEqual(method, "ring0")
        self.assertTrue(np.array_equal(area, inner))
        self.assertEqual(inner.sum(), 217)

    def test_collision(self):
        for f, flags, solid in [
            (2, 0, True),
            (3, 2048, True),
            (0, 0, False),
            (2, 1, False),
            (2, 16, False),
            (5, 0, False),
        ]:
            self.assertEqual(n.is_solid(dict(fid=f << 24, flags=flags)), solid)
        self.assertEqual(n.role("weed05", "Junk", 5), "debris")

    def test_direction_and_frames(self):
        def frame(dx, ink):
            return struct.pack(">HHIhhB", 1, 1, 1, dx, 0, ink)

        data = frame(0, 3) + frame(2, 7) + frame(0, 5) + frame(-3, 9)
        raw = (
            struct.pack(
                ">IHHH12h7I", 4, 0, 0, 2, *range(-6, 6), 0, 26, 0, 0, 0, 0, len(data)
            )
            + data
        )
        self.assertEqual(n.image_at(raw, 1, 1)[1:3], ((-8, 1), b"\t"))

    @unittest.skipUnless(os.getenv("ENV01_DAT"), "private input")
    def test_sources(self):
        a = n.Archive(Path(os.environ["ENV01_DAT"]))
        self.addCleanup(a.file.close)
        for x, y in [(1, 5), (3, 4), (8, 9)]:
            # Independent column decode using raw section offset, plus an
            # independent identity check reading back the object words.
            def raw(i):
                key = f"maps/desert{i}.map"
                buf = a.read(key)
                start = 236 + 4 * sum(
                    struct.unpack_from(">I", buf, k)[0] for k in (32, 48)
                )
                floor = [
                    int.from_bytes(buf[j + 2 : j + 4], "big") & 4095
                    for j in range(start, start + 40000, 4)
                ]
                level = n.Reader(a, key).decode()["floors"][0]
                self.assertEqual(floor, [t & 4095 for t in level["tiles"]])
                pins = n.Counter()
                for o in level["objects"]:
                    w = struct.unpack_from(">12I", buf, o["at"])
                    if w[11] >> 24 in (2, 3) and w[8] != 0x2000015 and not w[9] & 1:
                        pins[w[1:4] + w[6:10] + w[11:]] += 1
                return floor, pins

            first, left = raw(x)
            second, right = raw(y)
            self.assertEqual(first, second)
            self.assertTrue(left and left < right)


class Statistics(unittest.TestCase):
    def test_mask_normalisation(self):
        import study as s

        # All sites occupied in a notched window. Each displacement must
        # return exactly one after overlap correction, including large lags.
        full = n.grow(n.vector([20100]), 12)
        window = full & ~((n.PX > n.PX[20100]) & (n.PY > n.PY[20100]))
        proc = s.Pairs(window)
        np.testing.assert_allclose(proc.values(proc.sites)[1], 1, atol=1e-10)
        left = proc.sites[::3]
        right = proc.sites[1::3]
        np.testing.assert_allclose(
            proc.values(left, right)[1], proc.values(right, left)[1]
        )
        self.assertEqual(
            list(proc.envelope("x", "x", left, right, 9)),
            list(proc.envelope("x", "x", left, right, 9)),
        )

    def test_cluster_and_lattice(self):
        import study as s

        window = n.grow(n.vector([20100]), 12)
        proc = s.Pairs(window)
        h = n.H[n.grow(n.vector([20100]), 4)]
        self.assertGreater(proc.values(h)[1][0], 4)
        regular = n.H[window & (n.Q % 2 == 0) & (n.R % 2 == 0)]
        self.assertEqual(proc.values(regular)[0][0], 0)
        rng = np.random.default_rng(19)
        null = [
            proc.values(rng.choice(proc.sites, 80, replace=False))[1] for _ in range(99)
        ]
        np.testing.assert_allclose(np.mean(null, axis=0), 1, atol=0.09)
        d, _ = s.neighbours(np.array([20100, 20100, 20101]))
        np.testing.assert_allclose(d, [0, 0, 1])

    def test_islands(self):
        import study as s

        field = {(0, 0): "a", (1, 0): "a", (0, 1): "b", (2, 1): "a"}
        self.assertCountEqual(s.patches(field), [("a", 2), ("a", 1), ("b", 1)])
        self.assertEqual(len(list(s.adj(field))), 2)
        self.assertEqual(len(list(s.cluster(np.array([20100, 20101, 15781])))), 2)

    @unittest.skipUnless(os.getenv("ENV01_OUT"), "private results")
    def test_private(self):
        import study as s

        data = Path(os.environ["ENV01_OUT"])
        sites = s.read(data / "sites.csv")
        self.assertEqual(sum(x["origin"] == "unbound" for x in sites), 155)
        self.assertEqual(
            sum(int(x["levels"]) for x in sites if x["origin"] == "unbound"), 219
        )
        rows = s.read(data / "coverage.csv")
        self.assertEqual(sum(int(x["survey"]) for x in rows), len(rows) - 2)
        for x in rows:
            self.assertEqual(int(x["floorMismatch"]) + int(x["extraFloor"]), 0)
            self.assertEqual(x["linked"], x["samePin"])
            self.assertEqual(x["linked"], x["sameIDs"])
            masks = s.zones(data, x["ref"])
            for k in ("edge", "void", "water", "interior", "roof"):
                self.assertFalse(np.any(masks["core"] & masks[k]))
            self.assertFalse(np.any(masks["blocked"] & masks["walk"]))
        panel = [
            x["family"]
            for x in s.read(data / "panel.csv")
            if x["split"] in ("baseline", "holdout")
        ]
        self.assertEqual(len(panel), len(set(panel)))
        self.assertEqual(len(panel), len(s.BASE + s.HOLD))
        for x in s.read(data / "generated.csv"):
            self.assertEqual(
                int(x["connected"]) + int(x["islands"]) + int(x["denied"]),
                int(x["area"]),
            )
