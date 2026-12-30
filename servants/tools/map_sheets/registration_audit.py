"""Join a private scale-audit.mjs run to the installed alpha and strip keys."""
from base64 import b64decode
from collections import Counter
from functools import lru_cache
import gzip
from io import BytesIO
import json
from pathlib import Path
import sys

from PIL import Image


def audit(kit, directory):
    read = lambda path: json.loads(path.read_bytes())
    rows = read(directory/'definitions.json')
    index = read(kit/'survey/index.json')
    ink = {}
    contour = {}
    stats = Counter()

    @lru_cache(4)
    def page(name):
        return Image.open(kit/'survey/banks'/name).convert('RGBA').getchannel('A')

    def keys(image, count):
        assert not image.width % count
        alpha = image.convert('RGBA').getchannel('A')
        stride = image.width//count
        stats['animationKeys'] += count
        return [alpha.crop((i*stride, 0, (i+1)*stride, image.height)).getbbox() for i in range(count)]

    for r in rows:
        w, h = size = r.get('raw', r['pixels'])
        if 'sheet' in r:
            # Source-atop compositing cannot add alpha. Use the underlying
            # historical canvas, before its integral paint magnification.
            name, x, y = r['sheet']
            plane = page(name).crop((x, y, x+w, y+h))
        else:
            path = kit/r['art'] if not r['art'].startswith('../') else kit.parent/'servants'/r['source']
            plane = Image.open(path).convert('RGBA').getchannel('A')
        assert list(plane.size) == size, r['id']
        box = plane.getbbox()
        if r.get('measurement'):
            assert box and list(box) == r['measurement']['bounds'], r['id']
        if 'cycle' in r:
            bank = r['cycle']
            r['animation'] = keys(Image.open(kit/bank['art']), bank['count'])
        ink[r['id']] = box and [v/size[i%2] for i, v in enumerate(box)]
        stats['ink' if box else 'empty'] += 1
        r['fraction'] = ink[r['id']]
        ref = r.get('calibration') or r.get('measurement', {}).get('contour')
        if ref and ref.get('ink'):
            mask = Image.open(kit/ref['ink']).convert('RGBA').getchannel('A')
            assert list(mask.size) == ref['size']
            bounds = mask.getbbox()
            contour[r['id']] = bounds and [v/ref['size'][i%2] for i, v in enumerate(bounds)]
            r['sourceFraction'] = contour[r['id']]
    strips = {}
    for kind in ('fixtures', 'leaves'):
        for name, r in index[kind].items():
            strips[kind+'/'+name] = keys(Image.open(BytesIO(b64decode(r['png']))), r['count'])
    with gzip.open(directory/'alpha.json.gz', 'xt') as out:
        json.dump(dict(definitions=rows, strips=strips), out)
    reasons = Counter()
    with gzip.open(directory/'placements.jsonl.gz') as data, gzip.open(directory/'bounds.jsonl.gz', 'xt') as out:
        for raw in data:
            if b',"object",' not in raw:
                continue
            row = json.loads(raw)
            if row[1] != 'object':
                continue
            site, _, obj, _, part, rect, pivot, anchor, foot, reason, flags = row[:11]
            if row[27]['contour']:
                box = contour[part]
                stats['usingContour'] += 1
            else:
                box = ink[part]
            visible = box and [rect['xy'[i%2]]+v*rect['wh'[i%2]] for i, v in enumerate(box)]
            if len(row) > 25 and row[25]:
                visible = None
            out.write(json.dumps([site, obj, part, reason, visible])+'\n')
            reasons[reason] += 1
            stats['objects'] += 1
            if flags:
                assert reason
                stats['withOverrides'] += 1
    assert stats['objects'] == sum(g['objects'] for g in read(directory/'summary.json')['stats'].values())
    print(json.dumps(dict(stats=stats, reasons=reasons)))


if __name__ == '__main__':
    audit(Path(sys.argv[1]), Path(sys.argv[2]))
