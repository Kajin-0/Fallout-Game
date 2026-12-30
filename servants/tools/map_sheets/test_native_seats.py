import unittest
from PIL import Image
from native_seats import register
from silhouette_fit import fit


class NativeSeats(unittest.TestCase):
    def test_background_and_contact(self):
        src = Image.new('RGBA', (38, 27))
        src.paste('white', (4, 6, 30, 22))
        src.paste('white', (5, 22, 8, 27))
        for n in (1, 2, 4, 8):
            paint = Image.new('RGBA', (41*n+5, 34*n))
            paint.paste('white', (7*n, 4*n, 33*n, 20*n))
            r = fit(src, paint, [17, 22], regions=((4, 6, 30, 22), None),
                    landmarks=[((17, 22), (20*n, 20*n))])
            self.assertAlmostEqual(r['unit']*n, 1)
            self.assertLessEqual(r['landmark'], 1)
            self.assertLessEqual(r['bottom'], 1)
        with self.assertRaises(ValueError):
            fit(src, paint, [0, 0], regions=((-1, 0, 38, 27), None))

    def test_ledger_rejects_unsupported_geometry(self):
        item = dict(id='bench', hash='a'*64, view='u', identity=True,
                    frames=1, pixels=[102, 80], canvas=[52, 41],
                    subject=[1, 1, 52, 41], ink=[0, 0, 102, 80],
                    origin=[1, 1], unit=.5, agreement=.99, contact=[.5, .8],
                    pin=[18, 36], source='example.frm', seats=[])
        self.assertEqual(register(item)[-1], [.5, .8])
        for bad in (dict(identity=False), dict(unit=.55), dict(frames=7),
                    dict(origin=[1, 4]), dict(parts=[['a', 0, 0, 1]]),
                    dict(seats=[dict(key='court/file', checked=True, offset=[2, -44])])):
            with self.assertRaises(ValueError):
                register({**item, **bad})
