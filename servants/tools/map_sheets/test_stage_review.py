import unittest
from PIL import Image
from stage_review import paint_alias


class SharedBrush(unittest.TestCase):
    def test_join_uses_inverse_sheet_coordinates(self):
        base = Image.new('RGBA', (12, 4), 'black')
        base.putpixel((0, 0), (0, 0, 0, 0))
        parts = [(Image.new('RGBA', (6, 4), 'red'), (0, 0, 2, 1)),
                 (Image.new('RGBA', (6, 4), 'blue'), (-1, 0, 2, 1))]
        result = paint_alias(base, parts)
        self.assertEqual(result.getpixel((5, 2)), (255, 0, 0, 255))
        self.assertEqual(result.getpixel((6, 2)), (0, 0, 255, 255))
        self.assertEqual(result.getchannel('A').tobytes(), base.getchannel('A').tobytes())
        self.assertEqual(base.getpixel((5, 2)), (0, 0, 0, 255))

    def test_invalid_mapping(self):
        image = Image.new('RGBA', (6, 4))
        with self.assertRaises(ValueError):
            paint_alias(image, [(image, (0, 0, 0, 1))])
