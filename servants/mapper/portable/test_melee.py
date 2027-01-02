"""Exercise structure validation separately from the byte-digest gate."""
import unittest

try:
    from .melee import ACTORS, HITS, KEYS, validate
except ImportError:
    from melee import ACTORS, HITS, KEYS, validate


class MeleeTests(unittest.TestCase):
    def setUp(self):
        def take(actor, name):
            digest = f'{len(ACTORS)*sorted(KEYS).index(name)+sorted(ACTORS).index(actor):024x}'
            def layer(i):
                return [i*100, 0, 100, 256, 47, 222, ACTORS[actor]]
            return dict(src='art/Melee-'+digest+'.webp', sha256=digest, size=[1200, 256],
                        frames=[[[layer(i), layer(i)] for _ in range(6)] for i in range(12)],
                        ms=[100]*12, contact=HITS.get(name))
        self.bank = {actor: {name: take(actor, name) for name in KEYS} for actor in ACTORS}
        self.slash = self.bank['LongHairJacket']['hammer/Slash']

    def test_complete(self):
        validate(self.bank)

    def test_missing_or_static(self):
        self.slash['frames'] = self.slash['frames'][:1]*12
        self.assertRaises(ValueError, validate, self.bank)
        del self.bank['LongHairJacket']['hammer/Slash']
        self.assertRaises(ValueError, validate, self.bank)

    def test_released_late(self):
        self.bank['Vault']['knife/Throw']['contact'] += 1
        self.assertRaises(ValueError, validate, self.bank)

    def test_wrong_resolution(self):
        self.bank['Metal']['stick/Thrust']['frames'][2][5][0][-1] = 36
        self.assertRaises(ValueError, validate, self.bank)

    def test_missing_facing(self):
        self.slash['frames'][3].pop()
        self.assertRaises(ValueError, validate, self.bank)


if __name__ == '__main__':
    unittest.main()
