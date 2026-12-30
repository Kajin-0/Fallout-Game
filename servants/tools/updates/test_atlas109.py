"""Synthetic tests. No game art or private installations required."""
import unittest
from io import BytesIO

from PIL import Image

from atlas109 import crop, pack, repack, verify


class AtlasTest(unittest.TestCase):
    def setUp(self):
        image = self.image = Image.new('RGBA', (17, 10))
        image.putpixel((0, 0), (23, 15, 9, 113))
        image.putpixel((7, 9), (1, 2, 4, 1))
        image.putpixel((12, 4), (253, 222, 15, 255))
        self.row = dict(width=17, height=10, keys=2, times=[0, .5, 1],
                        frames=[[[0, 0, 8, 10, -3, 2], [0, 0, 8, 10, -4, 3],
                                 [8, 0, 9, 10, 6, -2]] for _ in range(6)])
        b = BytesIO()
        image.save(b, 'WEBP', lossless=True, exact=True)
        self.out, self.blob, self.stats = repack(self.row, b.getvalue())

    def test_identical_cells_retain_independent_pins_and_hold_times(self):
        self.assertEqual((self.stats['samples'], self.stats['unique']), (18, 2))
        self.assertEqual(self.out['times'], [0, .5, 1])
        a, b, c = self.out['frames'][0]
        self.assertEqual(a[:4], b[:4])
        self.assertNotEqual(a[4:], b[4:])
        atlas = Image.open(BytesIO(self.blob)).convert('RGBA')
        for old, new in zip(self.row['frames'][0], [a, b, c]):
            self.assertEqual(new[2:], old[2:])
            self.assertEqual(crop(self.image, old).tobytes(), crop(atlas, new).tobytes())
            x, y, w, h = new[:4]
            l, t, r, bottom = crop(atlas, new).getbbox()
            guard = atlas.crop((x+l-2, y+t-2, x+r+2, y+bottom+2))
            guard.paste((0, 0, 0, 0), (2, 2, r-l+2, bottom-t+2))
            self.assertIsNone(guard.getbbox())

    def test_changed_registration_or_missing_hold_is_rejected(self):
        self.out['frames'][0][1][-1] += 1
        with self.assertRaisesRegex(ValueError, 'registration'):
            verify(self.row, self.image, self.out, self.blob)
        with self.assertRaisesRegex(ValueError, 'cadence'):
            verify(self.row, self.image, dict(self.out, times=[0, 1]), self.blob)

    def test_hard_texture_limit(self):
        with self.assertRaises(ValueError):
            pack([(21, 5)], limit=20)
        with self.assertRaises(ValueError):
            pack([(12, 12)]*4, limit=20)


if __name__ == '__main__':
    unittest.main()
