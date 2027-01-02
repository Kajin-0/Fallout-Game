"""Verify the private, full-resolution class D/E/F banks before packaging."""
from hashlib import sha256
import json

BANK = '8212fa153c63c08a28ab08a85d08d1a4bf40618ff896f324bc70b9908fe6cab1'
ACTORS = dict(Vault=191.25, Jacket=127.5, Leather=127.5, Metal=127.5,
              Combat=127.5, PrimitiveMale=153, LongHairJacket=153, VaultFemale=153)
HITS = {'knife/Slash': 5, 'knife/Thrust': 4, 'knife/Throw': 4, 'stick/Slash': 7,
        'stick/Thrust': 4, 'hammer/Slash': 8, 'hammer/Thrust': 3}
KEYS = {f'{family}/{clip}' for family in ('knife', 'stick', 'hammer')
        for clip in ('Idle', 'Walk', 'Equip', 'Unequip', 'Dodge')} | HITS.keys() | {'stick/Reload'}
ARMOR = {'Combat', 'Jacket', 'Leather', 'Metal'}


def required(actor):
    # The issue wardrobe already owns its other takes.
    return {'stick/Reload'} if actor == 'VaultFemale' else KEYS


def check(ok, context):
    if not ok:
        raise ValueError('Invalid modeled melee bank ' + context)


def validate(bank):
    check(bank.keys() == ACTORS.keys(), 'actors')
    seen = set()
    for actor, takes in bank.items():
        check(takes.keys() == required(actor), actor)
        for key, take in takes.items():
            tag = actor + '/' + key
            page = take['src']
            check(page == 'art/Melee-' + take['sha256'][:24] + '.webp' and page not in seen, tag)
            seen.add(page)
            frames = take['frames']
            hit = take['contact']
            check(len(frames) == len(take['ms']) >= 5 and min(take['ms']) > 0, tag)
            check(hit == HITS.get(key) and (hit is None or 0 < hit < len(frames)-1), tag)
            if key == 'stick/Reload':
                check(take['ms'] == [40]*13, tag)
            extended = key == 'knife/Thrust' and actor in ARMOR
            if extended:
                check(len(frames) == 11 and sum(take['ms']) == 946, tag)
            distinct = [set() for _ in range(6)]
            for row in frames:
                check(len(row) == 6, tag)
                for d, layers in enumerate(row):
                    check(len(layers) == 2 and layers[0][6] == ACTORS[actor], tag)
                    distinct[d].add(tuple(layers[0][:4]))
                    for x, y, w, h, ox, oy, ppm in layers:
                        check(min(x, y) >= 0 and min(w, h, ppm) > 0 and
                              x+w <= take['size'][0] and y+h <= take['size'][1], tag)
            check(min(map(len, distinct)) >= len(frames)-(0 if extended or key == 'stick/Reload' else 1), tag)


def read_bank(root):
    raw = (root / 'Bank.json').read_bytes()
    check(sha256(raw).hexdigest() == BANK, 'manifest digest')
    bank = json.loads(raw)
    validate(bank)

    def pages():
        for takes in bank.values():
            for take in takes.values():
                data = (root / take['src'][4:]).read_bytes()
                check(sha256(data).hexdigest() == take['sha256'], take['src'])
                yield 'servants/' + take['src'], data
    return raw, pages()
