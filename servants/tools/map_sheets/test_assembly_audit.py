"""Compare private scale-audit outputs with the same installed content."""
from collections import Counter
import gzip
import itertools
import json
import math
from pathlib import Path
import sys


def compare(before, after):
    def doc(root, name):
        return json.loads((root / (name + '.json')).read_text())

    def rows(root):
        with gzip.open(root / 'placements.jsonl.gz') as stream:
            for raw in stream:
                if b',"object",' in raw:
                    row = json.loads(raw)
                    if row[1] == 'object':
                        yield row

    result = Counter()
    assert doc(before, 'transitions') == doc(after, 'transitions')
    assert doc(before, 'strips') == doc(after, 'strips')
    for a, b in itertools.zip_longest(doc(before, 'maps'), doc(after, 'maps')):
        assert a and b
        if a['rise'] != b['rise']:
            assert not b['survey'] and (a['rise'], b['rise']) == (194, 256), b['id']
            result['raised'] += 1
        assert dict(a, rise=b['rise']) == b, b['id']
        result['maps'] += 1
    pins = Counter()
    pairs = Counter()
    for a, b in itertools.zip_longest(rows(before), rows(after)):
        assert a and b
        where = b[0], b[2]
        assert a[:5] == b[:5] and a[7:9] == b[7:9] and a[10] == b[10], where
        assert a[13:15] == b[13:15] and a[16:23] == b[16:23], where
        assert b[5] == b[11], where
        pa, pb = a[27], b[27]
        for key in ('shapes', 'solid', 'sight', 'channels', 'workingEdge',
                    'target', 'joint', 'depth', 'face', 'lift'):
            assert pa.get(key) == pb.get(key), (where, key)
        result['objects'] += 1
        if b[18]:
            result['bound'] += 1
        if b[13]:
            result['doors'] += 1
        if a[5] != b[5]:
            result['changed'] += 1
        if 'union' in pb:
            for i, key in enumerate('xy'):
                pt = b[5][key] + pb['socket'][i] * b[5]['wh'[i]]
                assert abs(pt - pb['union'][i]) < 1e-6, where
            pairs[b[0], tuple(pb['union'])] += 1
        if 'course' in pb:
            course = pb['course']
            assert math.isclose(course['k'], 256/194), where
            dx, dy = pb['joint']
            for t in (-.5, 0, .5):
                x, y = b[7]['x'] + t*dx, b[7]['y'] + t*dy
                assert abs(course['b']*x + course['k']*y + course['c'] - y) < 1e-6, where
                if t:
                    pins[b[0], b[21], round(x, 4), round(y, 4)] += 1
            result['panels'] += 1
    assert pairs and all(n == 2 for n in pairs.values())
    assert pins
    result['paired stations'] = len(pairs)
    result['shared pins'] = sum(n > 1 for n in pins.values())
    result['single ends'] = sum(n == 1 for n in pins.values())
    return result


if __name__ == '__main__':
    print(json.dumps(compare(*map(Path, sys.argv[1:])), indent=2))
