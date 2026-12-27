"""Check the district turn after an aggressive companion draws enemy fire."""
from collections import Counter
import argparse
import json
from pathlib import Path


CITY = {'caravanMira':'Vault13Female', 'vexStacks':'LongHairJacket',
        'barracksServant':'PrimitiveFemale', 'ricoStacks':'PrimitiveMale'}


def city_attack(before, after, counts, case):
    name = after['id']
    pistol = name == 'vexStacks'
    human = name == 'caravanMira'
    seq = ['shoot/2','shoot/3'] if pistol else ['punch/'+str(i) for i in (range(3,9) if human else (2,3))]
    cue = 'pistol18' if pistol else 'punch'
    hz = after['hz']
    assert after['skins'][0] == CITY[name] and after['gear'][0] == ('pistol' if pistol else None), case
    assert after['states'][0][23:25] == after['pos'][2:4], case
    assert after['states'][0][17:19] == after['pos'][:2], case
    waits = [a[0] for a in after['actions'] if a[1:3] == ['wait', .64]]
    calls = [n for n,sound in after['cues'] if sound == cue]
    assert len(calls) == (1 if pistol else 2) and calls == waits, (case,calls,waits)
    for n in calls:
        assert after['states'][n-1][3]-after['states'][n][3] == (5 if pistol else 3), case
        assert before['frames'][0][n][0].startswith('idle/'), case
        assert after['frames'][0][n][0] == seq[0], case
        strip = [(i,p) for i,p,d in after['motion'][0] if 0 <= (i-n)/hz < .60]
        assert [p for i,p in strip if p.startswith(('shoot/','punch/'))] == seq, (case,strip)
        assert all((i-n)/hz < (.56 if pistol else .50) for i,p in strip if p in seq), case
        hit = after['states'][n][19] < after['states'][n-1][19]
        response = after['frames'][1][n][0]
        assert ('/React:' in str(response)) == hit, (case,n,hit,response)
        counts['partner_reactions' if hit else 'no_injury'] += 1
        counts['shot' if pistol else 'punch'] += 1


def close_attack(before, after, counts, case):
    sting = after['id'] == 'cisternScorp1'
    cue = 'sting' if sting else 'punch'
    idle = 'hit/5' if sting else 0
    strip = ['strike/' + str(i) for i in range(3, 11)] if sting else list(range(113, 118))
    expected = strip + [idle]
    calls = [n for n, sound in after['cues'] if sound == cue]
    waits = [a[0] for a in after['actions'] if a[1:3] == ['wait', .64]]
    assert len(calls) == 2 and calls == waits, (case, calls, waits)
    assert not [event for event in after['flashes'] if event[1] == 0], case
    hz = after['hz']
    for n in calls:
        assert after['states'][n-1][3] - after['states'][n][3] == 3, case
        assert before['frames'][0][n][0] == idle and after['frames'][0][n][0] == strip[0], case
        changes = [(i, p) for i, p, _ in after['motion'][0] if 0 <= (i-n)/hz < .60]
        assert [p for i, p in changes] == expected, (case, changes)
        assert all((i-n)/hz < .50 for i, p in changes if p in strip), (case, changes)
        hurt = [i for i, p, _ in after['motion'][1] if 0 <= (i-n)/hz < .60 and '/React:' in str(p)]
        if after['states'][n][19] < after['states'][n-1][19]:
            assert len(hurt) == 3 and hurt[0] == n and (hurt[-1]-n)/hz < .28, (case, hurt)
            counts['partner_reactions'] += 1
        else:
            assert not hurt, case
            counts['no_injury'] += 1
        counts[cue] += 1


def compare(base, candidate, fall=False):
    a, b = [json.loads(x.read_text()) for x in (base, candidate)]
    for r in (a, b):
        assert r['pass'] and not r['external'] and not r['errors']
    assert a['capture'] == b['capture'] and a['warm'] == b['warm']
    counts = Counter()
    for u, v in zip(a['rows'], b['rows'], strict=True):
        case = (v['spec'], v['d'], v['hz'])
        assert u.keys() == v.keys(), case
        for key in v:
            if key not in ('motion', 'frames', 'flashes'):
                assert u[key] == v[key], (case, key)
        counts.update(cases=1, ticks=len(v['states']), cues=len(v['cues']))
        for first, second in zip(u['frames'], v['frames'], strict=True):
            for x, y in zip(first, second, strict=True):
                # x/y here include cast rounding and the original impact shake.
                # The actor coordinates match exactly in the state log above.
                assert x and y and x[1:3] == y[1:3] and x[5:] == y[5:], (case, x, y)
        if v['id'] in CITY:
            city_attack(u, v, counts, case)
            continue
        if v['id'] in ('pitPromoter', 'cisternScorp1'):
            close_attack(u, v, counts, case)
            continue
        tick, kind, seconds = v['actions'][1][:3]
        assert kind == 'wait' and seconds == .64, case
        assert [tick, 'pistol18'] in v['cues'], case
        assert v['gear'][0] == 'pistol', case
        shooter, ally = v['motion']
        side = v['spec'].split(':')[3]
        shots = [(n, p, d) for n, p, d in shooter if str(p).startswith('pistol/High:')]
        flashes = [n for n, who, *_ in v['flashes'] if who == 0]
        if side in ('miss', 'drop'):  # jam / dropped weapon, no discharge
            assert not shots and not flashes, case
            counts['fumbles'] += 1
        else:
            expected = [('pistol/High:' + str(i), v['d']) for i in range(3, 9)]
            assert [(p, d) for n, p, d in shots] == expected, (case, shots)
            assert tick == shots[0][0] == flashes[0], (case, flashes)
            counts['discharges'] += 1
        if v['skins'][1] in ('Skirt', 'Vest'):
            assert u['frames'][1] == v['frames'][1], case
            counts['kept'] += 1
            continue
        if side == 'down':
            assert v['states'][tick][19] == 0 and v['states'][tick][25], case
            assert u['frames'][1][tick][0] == 'body/Supine:0', case
            ground = [p for n, p, _ in ally if n >= tick]
            prefix = ['body/Back:' + str(i) for i in range(10)] if fall else []
            assert ground == prefix + ['body/Supine:0'], (case, ground)
            assert u['frames'][1][-1] == v['frames'][1][-1], case
            counts['down'] += 1
            continue
        hurt = [(n, p) for n, p, d in ally if '/React:' in str(p) or p in (200, 201, 202, 203)]
        if side in ('miss', 'wide', 'drop'):
            assert not hurt and v['hp'][1] == v['states'][tick][19], case
            counts['no_injury'] += 1
        else:
            assert hurt and hurt[0][0] == tick and v['states'][tick][19] < v['hp'][1], (case, hurt)
            seq = [p - 200 if isinstance(p, int) else int(p.split(':')[-1]) for _, p in hurt]
            assert seq == ([2, 3, 2] if side == 'rear' else [0, 1, 0]), (case, seq)
            assert all((n-tick) / v['hz'] < .28 for n, p in hurt), case
            counts['partner_reactions'] += 1
        if 0 < v['states'][-1][13] < v['hp'][0]:
            contact = next(row[0] for row in v['states'] if row[13] < v['hp'][0])
            reply = [(n, p) for n, p, d in shooter if '/React:' in str(p)]
            assert reply and reply[0][0] == contact, (case, reply)
            counts['return_reactions'] += 1
    assert counts['cases']
    return counts


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('before', type=Path)
    parser.add_argument('after', type=Path)
    parser.add_argument('--fall', action='store_true', help='require the full nonlethal fall')
    args = parser.parse_args()
    print(json.dumps(compare(args.before, args.after, args.fall), sort_keys=True))
