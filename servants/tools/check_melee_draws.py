"""Check six-heading game draw receipts against the approved private bank.

Input is an array of [actor, item, clip, key, direction, resolved, page, rect].
Record the final body, not the first blit (which can be a shadow). A retained
registered page may have a different filename but must be byte-identical.
"""
import hashlib
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'mapper' / 'portable'))
from melee import ACTORS, read_bank, check

ITEMS = {
    'sledgehammer': ('hammer', ('Slash', 'Thrust')),
    'superSledge': ('hammer', ('Slash', 'Thrust')),
    'throwingKnife': ('knife', ('Throw', 'Slash')),
    'cattleProd': ('stick', ('Slash', 'Thrust', 'Reload')),
    'crowbar': ('stick', ('Slash',)),
    'combatKnife': ('knife', ('Thrust',)),
}


def audit(bank, records, art):
    expected = set()
    for actor in ACTORS:
        for item, (family, actions) in ITEMS.items():
            for action in ('Idle', 'Walk', 'Dodge', 'Equip', 'Unequip', *actions):
                if item == 'combatKnife' and action != 'Thrust':
                    continue
                if actor == 'VaultFemale' and (item, action) != ('cattleProd', 'Reload'):
                    continue
                name = family + '/' + action
                for key in range(len(bank[actor][name]['frames'])):
                    for d in range(6):
                        expected.add((actor, item, name, key, d))
    pages = {}
    for filename in art.rglob('*.webp'):
        pages.setdefault(filename.name, []).append(filename)
    digests = {}
    for actor, item, name, key, d, resolved, filename, source in records:
        token = actor, item, name, key, d
        tag = str(token)
        check(token in expected, 'unexpected or duplicate ' + tag)
        expected.remove(token)
        check(resolved == name + ':' + str(key), 'action or key ' + tag)
        take = bank[actor][name]
        if filename not in digests:
            check(len(pages.get(filename, [])) == 1, 'missing or ambiguous page ' + tag)
            digests[filename] = hashlib.sha256(pages[filename][0].read_bytes()).hexdigest()
        check(digests[filename] == take['sha256'], 'page identity ' + tag)
        rect = take['frames'][key][d][0]
        check(list(map(int, source.split('/'))) == rect[:4], 'body rectangle ' + tag)
    check(not expected, 'missing draws ' + str(len(expected)))
    return len(records)


if __name__ == '__main__':
    root, folder, observations = map(Path, sys.argv[1:])
    raw, _ = read_bank(root)
    print(audit(json.loads(raw), json.loads(observations.read_bytes()), folder / 'art'),
          'modeled melee draws verified')
