import json
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image
from registered_paint import align, digest, install, validate_groups


class Registration(unittest.TestCase):
    def setUp(self):
        self.ink = Image.new('RGBA', (12, 9))
        self.ink.paste('#bc5241', (2, 3, 5, 7))
        self.ink.paste('#0a2301', (7, 0, 12, 2))

    def test_housing_and_strip(self):
        names = ['frame/door', 'fixtures/door']
        rows = [dict(id='door', kind=k, members=names, scale=4, socket=[0, 1])
                for k in ['frame', 'fixtures']]
        validate_groups(rows)
        for broken in [rows[:1], [rows[0], dict(rows[1], scale=8)],
                       [rows[0], dict(rows[1], socket=None)],
                       [rows[0], dict(rows[1], members=names[::-1])]]:
            with self.assertRaisesRegex(ValueError, 'member'):
                validate_groups(broken)

    def test_padded_keys_and_transparent_trim(self):
        for n in (1, 2, 4, 8):
            up = self.ink.resize((12*n, 9*n), Image.Resampling.NEAREST)
            for x in (-1, 0, 17):
                copy = Image.new('RGBA', (12*n+18, 9*n+8))
                copy.paste(up, (x, 5))
                result = align(self.ink, copy, n, (x, 5), 2)
                self.assertEqual(result.tobytes(), up.tobytes())

    def test_provenance_and_duplicates(self):
        with TemporaryDirectory() as path:
            kit = Path(path)
            (kit/'survey').mkdir()
            (kit/'survey/index.json').write_text('{}')
            self.ink.save(kit/'art.png')
            piece = dict(id='rail', art='art.png', orientation='v',
                         pixels=self.ink.size, rgbaSHA256=digest(self.ink))
            (kit/'catalog.json').write_text(json.dumps(dict(pieces=[piece])))
            (kit/'survey/pieces.json').write_text('[]')
            row = dict(kind='frame', id='rail', source=digest(self.ink), view='v',
                       file='art.png', scale=1, keys=1, origin=[0, 0],
                       approved=sha256((kit/'art.png').read_bytes()).hexdigest())
            plan = kit/'plan.json'
            for change in [dict(source='wrong'), dict(view='u'), dict(keys=2),
                           dict(approved='unreviewed'), dict(id='missing'), {}]:
                rows = [dict(row, **change)] if change else [row, row]
                plan.write_text(json.dumps(rows))
                with self.assertRaises(ValueError):
                    install(kit, plan, kit/'out')
                self.assertFalse((kit/'out').exists())
            plan.write_text(json.dumps([dict(row, origin="auto")]))
            install(kit, plan, kit/'out')
            self.assertTrue((kit/'out/catalog.json').is_file())
            self.assertNotIn('registeredPaint', json.loads((kit/'catalog.json').read_text()))

    def test_find_padding(self):
        from silhouette_fit import check_replacement
        for n in (1, 2, 4, 8):
            border = (n+6, 13)
            big = Image.new('RGBA', (12*n+28, 9*n+18))
            big.paste(self.ink.resize((12*n,9*n), Image.Resampling.NEAREST), border)
            fit = check_replacement(self.ink, big, (5, 8), 'A', 'A')
            self.assertEqual(tuple(round(-d*n) for d in fit['shift']), border)
            self.assertEqual(fit['extent'][1]*fit['pivot'][1]+fit['shift'][1], 8)
            with self.assertRaises(ValueError):
                check_replacement(self.ink, big, (5, 8), 'A', 'B')
            with self.assertRaises(ValueError):
                check_replacement(self.ink, big.crop((0, 0, 9*n+border[0], big.height)), (5, 8), 'A', 'A')

    def test_faint_edges(self):
        plant = Image.new('RGBA', (6, 8), (109, 120, 111, 1))
        plant.paste('green', (2, 1, 4, 7))
        scaled = plant.resize((12, 16), Image.Resampling.NEAREST)
        self.assertEqual(align(plant, scaled, 2, (0, 0), 1).tobytes(), scaled.tobytes())
        scaled.paste('red', (4, 2, 8, 14))
        with self.assertRaises(ValueError):
            align(plant, scaled, 2, (0, 0), 1)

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
