"""Check the installed Vault suit against its private native registration records."""
from pathlib import Path
import argparse
import hashlib
import json
from PIL import Image
from wardrobe import BLUE, records, view
from install import tile, HEADINGS


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def inspect(install, prior, current):
    script = (install / 'servants/engine/male.js').read_text()
    field = json.JSONDecoder().raw_decode(script.split('window.fieldMotion=fieldClips(')[1])[0]
    actor = 'VaultFemale'
    bank = field['cast'][actor]
    sources = records(current, prior, actor)
    marks = json.loads((current / 'masters/phase/marks/VaultFemale.json').read_bytes())
    rows = {}
    for key, take in bank.items():
        path = sources[key]
        data = json.loads(path.read_bytes())
        atlas = data['atlas']
        file = install / 'servants/art/takes' / actor / atlas['file']
        assert take['src'] == file.relative_to(install / 'servants').as_posix(), key
        assert data['actor'] == actor and not data.get('partial'), key
        assert data.get('albedo', data.get('verification', {}).get('albedo')) == BLUE, key
        assert sha(file) == atlas['sha256'] and file.stat().st_size == atlas['bytes'], key
        assert len(data['frames']) == len(take['frames']) and take.get('order') == data.get('sampled'), key
        assert data['minimum'] >= -.005 and data['head_raster'] < 6e-7, key
        if key.split('/')[0] not in ('free', 'body'):
            assert marks[key]['receipt'] == sha(path), key
        if 'point' in take:
            pts = []
            for sample, sockets in zip(data['samples'], marks[key]['sockets'], strict=True):
                p = sockets.get('muzzle', sockets.get('tip'))
                pts.append(view(p, sample.get('tilt', sample.get('elevation', 22.5))) if p else None)
            assert pts == take['point'], key
        with Image.open(file) as im:
            assert list(im.size) == take['size'] == atlas['size'] and im.mode == 'RGBA', key
            alpha = im.getchannel('A')
            for i, row in enumerate(data['frames']):
                assert [c['view'] for c in row] == HEADINGS, key
                for d, c in enumerate(row):
                    assert [tile(c, im.size), tile(c['shadow'], im.size)] == take['frames'][i][d], key
                    x, y, w, h = c['rect']
                    assert alpha.crop((x, y, x+w, y+h)).getbbox(), (key, i, d)
        rows[key] = dict(file=file.name, source=path.parent.parent.name, sha256=atlas['sha256'],
                         frames=len(data['frames']), bytes=file.stat().st_size, size=take['size'],
                         sockets='point' in take, clock=data.get('clock'), order=take.get('order'))
    return rows


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    for field in ('install', 'prior', 'current'):
        p.add_argument(field, type=Path)
    a = p.parse_args()
    print(json.dumps(inspect(a.install, a.prior, a.current), indent=2))
