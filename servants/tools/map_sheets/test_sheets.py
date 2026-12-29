import json
from pathlib import Path
import tempfile
import unittest

from PIL import Image

from sheets import make_plan, split, check_manifest, pixels

KEY = (140, 215, 224)


class Sheets(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.base = Path(self.folder.name)
        self.inputs = self.base / 'inbox'
        self.inputs.mkdir()
        self.build = self.base / 'build'
        self.doc = self.build/'manifest.json'
        self.spec = dict(size=192, key=KEY, pages=[])
        for sheet in ['first','second']:
            group = []
            for n in range(4):
                key = sheet+str(n)
                group.append(dict(id=key, anchor=[3-n,8+n], refs=[{'z':2,'a':1}]))
                im = Image.new('RGBA',(16,12))
                im.paste((15+n*21,40,110,255),(1,2,6,9))
                im.putpixel((4,4),(0,0,0,0))
                im.putpixel((12,2 if sheet=='first' else 3),(5,4,2,255))
                im.save(self.base/(key+'.png'))
            self.spec['pages'].append(dict(name=sheet,grid=2,members=group))
        make_plan(self.spec,self.base,self.build)
        with Image.open(self.build/'Sheets/first.png') as f:
            self.page = f.copy()

    def run_page(self, im, filename='first.png'):
        im.save(self.inputs/filename)
        return split(self.doc,self.inputs,self.base/'result')

    def test_scaled_suffix_partial_and_pins(self):
        r = self.run_page(self.page.resize((288,288), Image.Resampling.NEAREST),
                          'first_remastered.png')
        self.assertEqual((r['review'],r['missing_sheets']),(0,['second.png']))
        for n,e in enumerate(r['entries']):
            self.assertEqual(e['anchor'],[3-n,8+n])
            with Image.open(self.base/(e['id']+'.png')) as im:
                self.assertEqual(pixels(im),e['rgba_hash'])
        self.assertRaises(FileExistsError,split,self.doc,self.inputs,self.base/'result')

    def test_missing_gutter_extended_outline_shift(self):
        im = self.page.copy()
        im.paste(KEY,(0,0,96,96))
        im.putpixel((96,20),(20,130,220))
        im.putpixel((14,120),(220,45,10))
        im.paste(self.page.crop((96,96,186,192)),(102,96))
        r = self.run_page(im)
        self.assertEqual(r['review'],4)
        self.assertIn('empty cell',r['entries'][0]['warnings'])
        self.assertIn('background differs at margin',r['entries'][1]['warnings'])
        self.assertIn('shift or changed extent',r['entries'][3]['warnings'])
        with Image.open(self.base/'result/first2.png') as result:
            self.assertIn((220,45,10,255),[p for _,p in result.getcolors()])

    def test_swapped_slots_with_same_shape(self):
        im = self.page.copy()
        im.paste(self.page.crop((96,0,192,96)),(0,0))
        im.paste(self.page.crop((0,0,96,96)),(96,0))
        r = self.run_page(im)
        self.assertEqual(r['review'],2)
        self.assertIn('possible reorder from first1',r['entries'][0]['warnings'])

    def test_wrong_size_or_shape(self):
        self.assertRaises(ValueError,self.run_page,self.page.crop((0,0,150,192)))

    def test_double_delivery(self):
        self.page.save(self.inputs/'first.png')
        self.assertRaises(ValueError,self.run_page,self.page,'first_remastered.png')

    def test_mirror_and_transparent_margin(self):
        with Image.open(self.base/'first0.png') as im:
            bigger=Image.new('RGBA',(23,20))
            bigger.paste(im.transpose(Image.Transpose.FLIP_LEFT_RIGHT),(2,0))
            bigger.save(self.base/'first1.png')
        self.assertRaisesRegex(ValueError,'mirror',make_plan,self.spec,self.base,self.base/'other')

    def test_unknown_name(self):
        self.assertRaises(ValueError,self.run_page,self.page,'renamed.png')

    def test_duplicate_slot(self):
        d=json.loads(self.doc.read_bytes())
        d['cells'][1]['cell']=d['cells'][0]['cell']
        self.assertRaises(ValueError,check_manifest,d)

    def test_missing_island(self):
        doc=json.loads(self.doc.read_bytes())
        cell=doc['cells'][0]
        x,y=cell['visible'][:2]
        z=cell['scale']
        self.page.paste(KEY,(x+11*z,y,x+12*z,y+z))
        r=self.run_page(self.page)
        self.assertEqual(r['review'],1)
        self.assertIn('shift or changed extent',r['entries'][0]['warnings'])

    def test_bad_registration(self):
        doc=json.loads(self.doc.read_bytes())
        doc['cells'][0]['pin'][0]+=1
        self.assertRaisesRegex(ValueError,'registration',check_manifest,doc)

    def test_repack_from_sorted_json(self):
        other = self.base / 'sorted'
        make_plan(json.loads(json.dumps(self.spec,sort_keys=True)), self.base, other)
        for f in self.build.rglob('*'):
            if f.is_file():
                self.assertEqual(f.read_bytes(), (other/f.relative_to(self.build)).read_bytes())

    def test_collision(self):
        self.spec['key']=[15,40,110]
        self.assertRaisesRegex(ValueError,'key',make_plan,self.spec,self.base,self.base/'again')


if __name__ == '__main__':
    unittest.main()
