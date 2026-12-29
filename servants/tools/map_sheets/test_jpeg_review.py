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

    def test_pinned_sheet_keeps_shadow_outside_frame(self):
        key = [141,206,215]
        cell = dict(grid=1,slot=1,key=key,native=[10,10],trim=[0,0,10,10],
                    visible=[200,200,400,400],size=[1024,1024],scale=20)
        source = Image.new('RGBA',(10,10),'gray')
        page = Image.new('RGB',(1024,1024),tuple(key))
        draw = ImageDraw.Draw(page)
        draw.rectangle((200,200,399,399), fill='brown')
        draw.rectangle((400,300,425,390), fill='black')
        image, info = extract(page,cell,source,pinned=True)
        self.assertEqual(info['box'],cell['visible'])
        self.assertEqual(image.getpixel((29,20)),image.getpixel((10,20)))
        with self.assertRaisesRegex(ValueError,'Inconsistent sheet scale'):
            extract(page,dict(cell,scale=21),source,pinned=True)
