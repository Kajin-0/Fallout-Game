"""Purely synthetic inputs for the registered-cell release path."""
import unittest
from PIL import Image
from hybrid109 import assemble, encode, verify_page


class Hybrid109(unittest.TestCase):
    def test_holds_preserve_distinct_signed_origin_and_shadow(self):
        a = Image.new('RGBA', (21, 13))
        a.putpixel((0, 0), (23, 15, 9, 113))
        a.putpixel((20, 12), (7, 5, 3, 1))
        b = a.copy()
        b.putpixel((10, 7), (128, 44, 19, 255))
        records = [(a, [21, 13, -5, 11]), (b, [21, 13, 18, -6]),
                   (a.copy(), [21, 13, 12, 9])]
        page, frames, stats = assemble(records)
        self.assertEqual(stats['unique'], 2)
        self.assertEqual(frames[0][:4], frames[2][:4])
        self.assertNotEqual(frames[0][4:], frames[2][4:])
        blob = encode(page, 6)
        verify_page(records, frames, blob, page.size)
        frames[1][4] -= 1
        with self.assertRaisesRegex(ValueError, 'registration|Registration'):
            verify_page(records, frames, blob, page.size)

    def test_clipped_adjacent_matte_and_missing_frames_rejected(self):
        image = Image.new('RGBA', (8, 8), 'white')
        entries = [(image, [8, 8, 0, 0])]
        page, frames, _ = assemble(entries)
        page.putpixel((1, 3), (23, 15, 9, 15))
        with self.assertRaisesRegex(ValueError, 'margin'):
            verify_page(entries, frames, encode(page, 6), page.size)
        with self.assertRaises(ValueError):
            verify_page(entries, [], encode(page, 6), page.size)
        with self.assertRaisesRegex(ValueError, 'Empty'):
            assemble([(Image.new('RGBA', (3, 5)), [3, 5, 0, 2])])
