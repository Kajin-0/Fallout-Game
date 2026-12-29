import unittest
from PIL import Image, ImageDraw
from jpeg_review import extract


class Registration(unittest.TestCase):
    def test_detached_pin(self):
        key = [140,206,215]
        source = Image.new('RGBA',(20,40))
        ImageDraw.Draw(source).rectangle((0,0,19,19),fill='black')
        source.putpixel((10,39),(0,0,0,255))
        page = Image.new('RGB',(1024,1024),tuple(key))
        ImageDraw.Draw(page).rectangle((312,112,711,511),fill='brown')
        cell = dict(grid=1,slot=1,key=key,native=[20,40],
                    visible=[312,112,712,912],size=[1024,1024])
        image, info = extract(page,cell,source)
        self.assertEqual(info['aspect'],1)
        self.assertGreater(info['iou'],.99)
        self.assertEqual(image.getpixel((30,117)),(0,0,0,255))
        self.assertEqual(image.getchannel('A').tobytes(),
                         source.getchannel('A').resize(image.size, Image.Resampling.NEAREST).tobytes())
        with self.assertRaisesRegex(ValueError,'Empty slot'):
            extract(Image.new('RGB',page.size,tuple(key)),cell,source)
