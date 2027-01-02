"""Exercise structure validation separately from the byte-digest gate."""
import unittest

try:
    from .melee import ACTORS, HITS, KEYS, validate
except ImportError:
    from melee import ACTORS, HITS, KEYS, validate


class MeleeTests(unittest.TestCase):
    def test_recovery_and_exchange(self):
        for key in ('knife/Thrust', 'stick/Reload'):
            take = self.bank['Combat'][key]
            original = take['frames'][6]
            take['frames'][6] = take['frames'][5]
            self.assertRaises(ValueError, validate, self.bank)
            take['frames'][6] = original
            take['ms'][6] += 1
            self.assertRaises(ValueError, validate, self.bank)
            take['ms'][6] -= 1

    def setUp(self):
        def take(actor, name):
            digest = f'{len(ACTORS)*sorted(KEYS).index(name)+sorted(ACTORS).index(actor):024x}'
            ms = [40]*13 if name == 'stick/Reload' else [86]*11
            def layer(i):
                return [i*100, 0, 100, 256, 47, 222, ACTORS[actor]]
            return dict(src='art/Melee-'+digest+'.webp', sha256=digest, size=[1300, 256],
                        frames=[[[layer(i), layer(i)] for _ in range(6)] for i in range(len(ms))],
                        ms=ms, contact=HITS.get(name))
        self.bank = {actor: {name: take(actor, name) for name in (KEYS if actor != 'VaultFemale' else ['stick/Reload'])} for actor in ACTORS}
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
