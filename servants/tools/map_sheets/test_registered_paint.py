import unittest

from PIL import Image
from registered_paint import align


class Registration(unittest.TestCase):
    def setUp(self):
        self.ink = Image.new('RGBA', (12, 9))
        self.ink.paste('#bc5241', (2, 3, 5, 7))
        self.ink.paste('#0a2301', (7, 0, 12, 2))

    def test_padded_keys_and_transparent_trim(self):
        for n in (1, 2, 4, 8):
            up = self.ink.resize((12*n, 9*n), Image.Resampling.NEAREST)
            for x in (-1, 0, 17):
                copy = Image.new('RGBA', (12*n+18, 9*n+8))
                copy.paste(up, (x, 5))
                result = align(self.ink, copy, n, (x, 5), 2)
                self.assertEqual(result.tobytes(), up.tobytes())

    def test_damage(self):
        wrong = self.ink.copy()
        wrong.paste('yellow', (7, 0, 12, 2))
        for image, n, x, keys in [(self.ink, 3, 0, 2), (self.ink, 1, 2, 2),
                                 (self.ink, 1, -1, 2), (self.ink, 1, 0, 5),
                                 (self.ink.crop((0, 0, 11, 9)), 1, 0, 2),
                                 (wrong, 1, 0, 2)]:
            with self.assertRaises(ValueError):
                align(self.ink, image, n, (x, 0), keys)


if __name__ == '__main__':
    unittest.main()
