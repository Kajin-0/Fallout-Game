import unittest

import numpy as np

from standing_metrics import HEADINGS, angle, compare, rotation_gap, validate_grid


class StandingTests(unittest.TestCase):
    def setUp(self):
        self.a = np.zeros((20, 25), bool)
        self.a[2:12, 4:10] = True

    def test_identity_and_offset(self):
        same = compare(self.a, self.a)
        self.assertEqual((same['iou'], same['mean_px'], same['p95_px']), (1, 0, 0))
        move = compare(self.a, np.roll(self.a, 2, axis=1), 2)
        self.assertEqual((move['iou'], move['delta_px2'], move['p95_px']), (.5, 0, 1))
        self.assertEqual(move['ref_only_px2'], 5)

    def test_hole(self):
        b = self.a.copy()
        b[6:8, 6:8] = False
        stats = compare(self.a, b, 2)
        self.assertEqual(stats['delta_px2'], -1)
        self.assertGreater(stats['mean_px'], 0)
        self.assertEqual(stats['mean_px'], compare(b, self.a, 2)['mean_px'])

    def test_validation(self):
        with self.assertRaises(ValueError):
            compare(self.a, ~self.a.T)
        with self.assertRaises(ValueError):
            compare(self.a, self.a, 0)
        rows = [dict(model='ref', view=d) for d in HEADINGS]
        validate_grid(rows, ['ref'])
        for invalid in (rows * 2, rows[:-1], rows + [dict(model='other', view='E')]):
            with self.assertRaises(ValueError):
                validate_grid(invalid, ['ref'])

    def test_axes(self):
        x, y, z = np.eye(3)
        self.assertEqual(angle(x, -x), 180)
        self.assertIsNone(angle(x, x * 0))
        self.assertAlmostEqual(rotation_gap(np.eye(3), [y, -x, z]), 90)
        with self.assertRaises(ValueError):
            rotation_gap(np.eye(3), [y, x, z])
        with self.assertRaises(ValueError):
            rotation_gap(np.eye(3), 1.001 * np.eye(3))
        self.assertAlmostEqual(rotation_gap(np.eye(3), 1.000008 * np.eye(3)), 0)

    def test_mask_replay(self):
        import csv
        from pathlib import Path
        from tempfile import TemporaryDirectory

        from PIL import Image

        from standing_metrics import audit_masks

        with TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'Data').mkdir()
            masks = root / 'Masks' / 'sample'
            masks.mkdir(parents=True)
            stats = compare(self.a, self.a, 2)
            with (root / 'Data' / 'Silhouettes.csv').open('w', newline='') as output:
                writer = csv.DictWriter(output, fieldnames=['model', 'view', *stats])
                writer.writeheader()
                for direction in HEADINGS:
                    writer.writerow(dict(model='sample', view=direction, **stats))
                    Image.fromarray(self.a.astype('B') * 3).save(masks / (direction + '.png'))
            self.assertEqual(audit_masks(root, ['sample'], 'sample', 2), 6)
            Image.fromarray(self.a.astype('B')).save(masks / 'W.png')
            with self.assertRaises(ValueError):
                audit_masks(root, ['sample'], 'sample', 2)

    def test_paired_masks(self):
        import csv
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from PIL import Image
        from standing_metrics import audit_masks

        with TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'Data').mkdir()
            subjects = ['base', 'outfit']
            rows = []
            for subject in subjects:
                old = self.a if subject == 'base' else np.roll(self.a, 2, axis=0)
                for name, mask in [('Masks', self.a), ('BeforeMasks', old)]:
                    directory = root / name / subject
                    directory.mkdir(parents=True)
                    raw = self.a.astype('B') + 2 * mask.astype('B')
                    for direction in HEADINGS:
                        Image.fromarray(raw).save(directory / (direction + '.png'))
                before = compare(self.a, old, 2)
                for direction in HEADINGS:
                    rows.append(dict(model=subject, view=direction, **compare(self.a, self.a, 2),
                                     **{'before_' + k: v for k, v in before.items()},
                                     changed_px2=6 if subject == 'outfit' else 0,
                                     delta_iou=1-before['iou']))
            with (root / 'Data' / 'Silhouettes.csv').open('w', newline='') as output:
                writer = csv.DictWriter(output, fieldnames=rows[0])
                writer.writeheader()
                writer.writerows(rows)
            self.assertEqual(audit_masks(root, subjects, 'base', 2, paired=True), 12)
            target = root / 'BeforeMasks' / 'outfit' / 'NW.png'
            for raw in [self.a.astype('B') * 3, np.ones_like(self.a, 'B')]:
                Image.fromarray(raw).save(target)
                with self.assertRaises(ValueError):
                    audit_masks(root, subjects, 'base', 2, paired=True)
