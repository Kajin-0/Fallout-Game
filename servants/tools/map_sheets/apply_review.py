"""Apply reviewed AR01 paint only to exact static survey aliases in a disposable stage."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from PIL import Image


def digest(data):
    return sha256(data).hexdigest()


def replace(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    Path(f.name).replace(path)


def apply(release, review, approvals, stage):
    cells = {c['id']: c for c in json.loads((release/'manifest.json').read_text())['cells']}
    hashes = json.loads(approvals.read_text())
    index = 'kit/survey/pieces.json'
    sums = stage/'SHA256SUMS'
    files = {s[66:]: s[:64] for s in sums.read_text().splitlines()}
    data = (stage/index).read_bytes()
    if digest(data) != files[index] or not hashes:
        raise ValueError('Invalid stage or empty selection')
    pieces = json.loads(data)
    rows = {p['id']:p for p in pieces}
    writes, changed = {}, {}
    for key, expected in hashes.items():
        c = cells[key]
        art = rows[c['editor_id']]['art']
        base = stage/'kit'/art
        raw = (review/(key+'.png')).read_bytes()
        paint = Image.open(review/(key+'.png')).convert('RGBA')
        orig = Image.open(base).convert('RGBA')
        size = tuple(v*3 for v in orig.size)
        if (digest(base.read_bytes()) != c['installed_original_sha256']
                or digest(paint.tobytes()) != expected or paint.size != size
                or orig.getchannel('A').resize(size, Image.Resampling.NEAREST).tobytes()
                != paint.getchannel('A').tobytes() or c['frame_count'] != 1):
            raise ValueError('Source, approval or alpha mismatch '+key)
        name = 'registration-'+expected[:20]
        path = 'survey/coats/'+name+'.png'
        for alias in c['aliases']:
            if alias['kind'] != 'survey':
                continue
            p = rows[alias['key']]
            if (alias['ref'] != c['frm'] or p.get('projectArt') != c['frm']
                    or alias['turn'] != c['direction'] or alias['frame'] != c['frame']
                    or alias['path'] != art or p['art'] != art or p.get('loop')
                    or p['pixels'] != c['native'] or p['layer'] != 'props'):
                continue
            if p['id'] in changed:
                raise ValueError('Duplicate alias '+p['id'])
            p.pop('registration', None)
            p['extra'] = dict(id=name, art=path, thumb=path, pixels=list(size),
                              rgbaSHA256=expected, tags=['ar01',key])
            changed[p['id']] = key
        if changed.get(c['editor_id']) != key:
            raise ValueError('Primary alias missing '+key)
        writes['kit/'+path] = raw
    for rel, raw in writes.items():
        if (stage/rel).exists() and (stage/rel).read_bytes() != raw:
            raise ValueError('Paint collision '+rel)
    writes[index] = json.dumps(pieces,ensure_ascii=False,separators=(',',':')).encode()
    for rel, raw in writes.items():
        replace(stage/rel, raw)
        files[rel] = digest(raw)
    replace(sums, ''.join(f'{files[k]}  {k}\n' for k in sorted(files)).encode())
    return changed


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('release','review','approvals','stage'):
        parser.add_argument(arg,type=Path)
    print(json.dumps(apply(**vars(parser.parse_args())),indent=2))
