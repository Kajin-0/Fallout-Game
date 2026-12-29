import hashlib
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from frame_fit import inspect_image, record, validate_candidate


class Registered(unittest.TestCase):
    def test_registration(self):
        with tempfile.TemporaryDirectory() as root:
            base = Path(root)
            ink = Image.new('RGBA', (31, 45))
            ink.paste('black', (3, 2, 29, 45))
            paint = ink.resize((93, 135), Image.Resampling.NEAREST)
            for name, image in [('a', ink), ('b', paint)]:
                image.save(base/name, 'PNG')
            sha = inspect_image(base/'b')[2]
            self.assertEqual(validate_candidate(ink, paint, sha), paint.size)
            p = dict(id='tap', layer='props', pixels=[93, 135], art='b', rgbaSHA256=sha,
                     pivot=[.5, .8])
            s = dict(id='source', layer='props', pixels=[31, 45], art='a', pivot=[12/31, 48/45],
                     projectArt='source', width=62*126/96, height=120, survey=True,
                     tags=['key-0','turn-0'], registration=['tap', [0, 0, 1, 1]])
            pair = dict(frm='source', alias='source', offset=[3,-4], paint=sha, evidence='test',
                        inkHash=inspect_image(base/'a')[2], align=[0,0,1,1])
            fit = record(base, p, s, pair)
            self.assertEqual(fit['pin'], [12, 48])
            self.assertEqual(fit['visible'], [3,2,29,45])
            self.assertEqual(fit['native'], [62,90])
            p['frameFit'] = fit
            self.assertEqual(record(base, p, s, pair), fit)
            for change in (dict(alias='other'), dict(offset=[0,0]), dict(align=[1,1,1,1])):
                with self.assertRaises(ValueError):
                    record(base, p, s, {**pair, **change})
            paint.putpixel((0,0), (255,255,255,255))
            paint.save(base/'b', 'PNG')
            with self.assertRaises(ValueError):
                record(base, p, s, pair)
            with self.assertRaises(ValueError):
                validate_candidate(ink, paint, hashlib.sha256(paint.tobytes()).hexdigest())
