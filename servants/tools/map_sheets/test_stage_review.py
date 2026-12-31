import unittest
from PIL import Image
from stage_review import paint_alias, source_binding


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

    def test_partial_strip_preserves_join_and_outer_detail(self):
        base = Image.new('RGBA', (12, 4), 'black')
        strip = Image.new('RGBA', (6, 4), 'red')
        for edge, offset, expected in [('right', 0, [255,255,255,189,66,0]),
                                      ('left', -1, [0,66,189,255,255,255])]:
            result = paint_alias(base, [(strip, (offset, 0, 2, 1))], (edge, 4))
            start = -offset * 6
            self.assertEqual([result.getpixel((start+i, 1))[0] for i in range(6)], expected)
            self.assertEqual(result.getchannel('A').tobytes(), base.getchannel('A').tobytes())

    def test_legacy_editor_registration_must_match_review(self):
        cell = {'id': 'B01-01'}
        pin = ['tank', [0, 0, 1, 1]]
        row = {'layer': 'props', 'registration': pin}
        plan = {'registrations': {'B01-01': pin}}
        self.assertEqual(source_binding(cell, row, plan), ('props', ['tank']))
        for bad in ({}, {'registrations': {'B01-01': ['tank', [0, 0, 2, 1]]}}):
            with self.assertRaises(ValueError):
                source_binding(cell, row, bad)
        with self.assertRaises(ValueError):
            source_binding(cell, dict(row, layer='walls'), plan)
        plan['registrations']['B01-01'] = None
        self.assertEqual(source_binding(cell, {'layer':'props'}, plan), ('props', []))

    def test_ar04_pins_even_when_only_the_survey_changes(self):
        cell = dict(id='D02-01', layer='props', keys=['brush'])
        pin = ['brush', [0, 0, 1, 1]]
        row = dict(layer='props', registration=pin)
        plan = dict(registrations={'D02-01': pin})
        self.assertEqual(source_binding(cell, row, plan), ('props', ['brush']))
        for bad in [dict(row, registration=['brush', [0, 0, 1, .9]]),
                    dict(row, reviewPaint={'id': 'older'}), dict(layer='props')]:
            with self.assertRaises(ValueError):
                source_binding(cell, bad, plan)
        cell['keys'] = []
        with self.assertRaises(ValueError):
            source_binding(cell, row, plan)
        with self.assertRaises(ValueError):
            source_binding(cell, dict(layer='props'), {})
        plan['registrations']['D02-01'] = None
        self.assertEqual(source_binding(cell, dict(layer='props'), plan), ('props', []))

    def test_ar04_preserves_gameplay_tags_from_both_donor_paths(self):
        from stage_review import review_tags
        donor = dict(id='timber', tags=['fallen', 'fence'])
        for row in [dict(registration=['timber', [0,0,1,1]]), dict(extra=donor)]:
            self.assertEqual(review_tags('D01-01', row, {'timber': donor}),
                             ['reviewed', 'D01-01', 'timber', 'fallen', 'fence'])
            self.assertEqual(review_tags('B01-01', row, {}), ['reviewed', 'B01-01'])
        self.assertEqual(review_tags('D01-02', {}, {}), ['reviewed', 'D01-02'])
