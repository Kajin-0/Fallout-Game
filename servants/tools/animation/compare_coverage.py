"""Differential test for offline compositor coverage receipts."""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path

HEADINGS = ('NE', 'E', 'SE', 'SW', 'W', 'NW')


def memory(report):
    rows = [r for r in report['memory'] if r['seen'] == r['read'] and r['read'] > 0]
    if not rows:
        raise ValueError('No complete browser sample')
    peak = max(rows, key=lambda r:r['pssKiB'])
    def mib(n):
        return round(n / 1024, 3)
    return dict(load_ms=report['loadMs'], samples=len(rows),
                skipped=len(report['memory'])-len(rows),
                max_sampled_pss_MiB=mib(peak['pssKiB']),
                max_phase=peak['phase'], last_pss_MiB=mib(rows[-1]['pssKiB']),
                last_renderer_MiB=mib(rows[-1]['rendererKiB']))


def allowed(a, k):
    if a == 'Combat' and isinstance(k, str) and k.split(':')[0] in {
            'spear/Ready', 'spear/Equip', 'spear/Low', 'spear/Thrust',
            'spear/Throw', 'spear/Near'}:
        return 'spear'
    if a in ('Leather', 'Jacket', 'Metal') and k == 'huntingRifle/Equip:5':
        return 'rifle'
    return None


def compare(first, second, size):
    result = dict(size=size, actors={}, unexpected=[], differences=[], profiles={})
    for role, doc in [('pre', first), ('candidate', second)]:
        if not doc['complete'] or doc['errors']:
            raise ValueError('Incomplete sweep')
        q = doc['sizes'][size]
        if q['total'] != 25524 or q['shadows'] != 3942:
            raise ValueError('Missing actor or shadow')
        result['profiles'][role] = memory(doc)
    x, y = [d['sizes'][size] for d in (first, second)]
    for name in ('rect','wideRect','canvas','batch'):
        if x[name] != y[name]:
            raise ValueError('Capture layout mismatch')
    left, right = x['signatures'], y['signatures']
    if left.keys() != right.keys():
        raise ValueError('Changed actors')
    for actor in left:
        c = Counter()
        for before, after in zip(left[actor], right[actor], strict=True):
            if before[:2] != after[:2] or before[3:] != after[3:]:
                raise ValueError('Different pose order or bounds')
            group, key = before[:2]
            if len(before[2]) != 6:
                raise ValueError('Not six facings')
            for direction, old, new in zip(HEADINGS,before[2],after[2],strict=True):
                if old[3] or new[3] or min(old[2], new[2]) <= 0 or old[4]!=new[4]:
                    raise ValueError('Invalid edge, coverage or shadow')
                c['views'] += 1
                c['shadows'] += new[4]
                if old == new:
                    c['identical'] += 1
                    continue
                why = allowed(actor,key)
                diff = dict(actor=actor, group=group, key=key, direction=direction,
                            old=old, new=new, reason=why)
                result['differences'].append(diff)
                if not why:
                    result['unexpected'].append(diff)
                c[why or 'unexplained'] += 1
        result['actors'][actor] = dict(c)
    result['totals'] = dict(sum((Counter(v) for v in result['actors'].values()), Counter()))
    return result


def main():
    parser = ArgumentParser()
    for name in ('before','after','output'):
        parser.add_argument(name, type=Path)
    parser.add_argument('size', choices=['148','214'])
    args = parser.parse_args()
    result = compare(json.loads(args.before.read_text()), json.loads(args.after.read_text()), args.size)
    args.output.write_text(json.dumps(result, indent=1)+'\n')
    print(result['totals'], result['profiles'])
    if result['unexpected']:
        raise ValueError('Unexpected changes. See receipt')
    if result['totals']['rifle'] != 18 or result['totals']['spear'] < 1:
        raise ValueError('Expected changed samples absent')


if __name__=='__main__':
    main()
