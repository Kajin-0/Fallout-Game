"""Check delivered actor pages against an unpacked control, including gutters.

Arguments are two servants roots and a new report path. Both roots may be
independent private regional exports. No bake receipts are needed.
"""
import argparse
from collections import Counter, defaultdict
from functools import lru_cache
import hashlib
import json
import math
from pathlib import Path

from PIL import Image


def bank(root):
    marker = 'window.actorTakes=registeredTakes('
    text = (root/'engine/male.js').read_text()
    assert text.count(marker) == 1
    return json.JSONDecoder().raw_decode(text, text.index(marker)+len(marker))[0]


@lru_cache(3)
def page(path):
    with Image.open(path) as img:
        assert img.mode == 'RGBA'
        return img.copy()


def get(root, take):
    path = root/take['src']
    img = page(path)
    assert list(img.size) == take['size']
    return img


def compare_layers(a, b, left, right):
    assert len(a) == len(b) == 6
    count = 0
    for old, new in zip(a, b, strict=True):
        assert 2 <= len(old) == len(new) <= 4
        assert old[3:] == new[3:]  # Muzzle and contact markers
        for r, s in zip(old[:3], new[:3], strict=True):
            if r is None:
                assert s is None
                continue
            assert len(r) == len(s) == 7 and r[2:] == s[2:]
            w, h = r[2:4]
            layers = []
            for im, (x, y, *_) in ((left,r), (right,s)):
                rect = (x-4, y-4, x+w+4, y+h+4)
                assert min(rect) >= 0 and rect[2] <= im.width and rect[3] <= im.height
                layers.append(im.crop(rect).tobytes())
            assert layers[0] == layers[1], 'Different layer or gutter'
            count += 1
    return count


def total(root, files):
    hashes = hashlib.sha256()
    record = Counter()
    for src in sorted(files):
        raw = (root/src).read_bytes()
        hashes.update(src.encode()+b'\0'+hashlib.sha256(raw).digest())
        record['bytes'] += len(raw)
        with Image.open(root/src) as im:
            record['pixels'] += math.prod(im.size)
    return dict(record, pages=len(files), sha256=hashes.hexdigest())


def compare(old, new):
    previous, current = bank(old), bank(new)
    assert previous.keys() == current.keys()
    used = [set(), set()]
    pages = defaultdict(list)
    groups = defaultdict(dict)
    checks = Counter()
    for actor, roles in previous.items():
        assert roles.keys() == current[actor].keys()
        for key, a in roles.items():
            b = current[actor][key]
            if a.get('native'):
                assert a == b
                checks['native'] += 1
                continue
            tag = actor+'/'+key.split('/')[0]
            for refs, item in zip(used, (a,b)):
                refs.add(item['src'])
            pages[b['src']].append(tag)
            if a == b:
                assert (old/a['src']).read_bytes() == (new/b['src']).read_bytes()
                checks['untouched'] += 1
                continue
            assert a['src'] != b['src'] and 'flight' not in a and 'ventLength' not in a
            skip = {'src','size','frames'}
            assert {k:v for k,v in a.items() if k not in skip} == {k:v for k,v in b.items() if k not in skip}
            left, right = get(old,a), get(new,b)
            checks['moved'] += 1
            groups[tag][key] = [len(a['frames']), b['src']]
            for r,s in zip(a['frames'], b['frames'], strict=True):
                checks['cells'] += 6
                checks['layers'] += compare_layers(r,s,left,right)
    assert all(len(set(v)) == 1 for v in pages.values())
    assert groups and len(used[0]) > len(used[1])
    for root, live in zip((old,new),used):
        for src in used[0] | used[1]:
            assert (root/src).is_file() == (src in live), 'Stale or missing page'
    assert (old/'engine/identity-data.js').read_bytes() == (new/'engine/identity-data.js').read_bytes()
    before, after = total(old, used[0]), total(new, used[1])
    assert before['bytes'] > after['bytes'] and before['pixels'] > after['pixels']
    return dict(before=before, after=after, checks=checks, groups=groups)


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Assertions required')
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('before', type=Path)
    p.add_argument('after', type=Path)
    p.add_argument('report', type=Path)
    args = p.parse_args()
    verified = compare(args.before,args.after)
    with args.report.open('x') as f:
        json.dump(verified, f, indent=1)
    print({k:v for k,v in verified.items() if k != 'groups'})
