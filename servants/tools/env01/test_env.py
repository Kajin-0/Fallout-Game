import os
from pathlib import Path
import struct
import unittest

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
        self.assertEqual(n.role("weed05", "Junk", 5), "other")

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
