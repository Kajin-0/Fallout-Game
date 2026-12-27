"""Verify selected local A03 pose receipts against the sealed catalog pages.

Use the private source gallery with its original page links and the seal
receipt from independent extraction. This checks the registered source
geometry and posed samples, not the visual quality of the performances.
The original game plates are checked separately by check_native.
"""
import argparse
import hashlib
import json
from pathlib import Path


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    with path.open('rb') as src:
        return hashlib.file_digest(src, 'sha256').hexdigest()


def guard(record):
    obj = record.get('verification', record.get('guard'))
    if 'geometry' in obj:
        obj = obj['geometry']
    if isinstance(obj.get('source'), dict):
        obj = obj['source']
    keys = ('source', 'protected', 'immutable', 'textures', 'rest', 'region')
    return {k: obj[k] for k in keys}


def audit(root, gallery, receipt, guides):
    # Look up receipts by their exact rendered file. This also handles
    # superseded takes with the same motion name in a different batch.
    if not guides.is_dir():
        raise FileNotFoundError(guides)
    hashes = read(receipt)['hashes']
    pages = {p.resolve(): 'Pages/' + p.name for p in (gallery/'Pages').iterdir()}
    selected = {p: key for p, key in pages.items() if p.is_relative_to(root)}
    if not selected or digest(gallery/'Bank.js') != hashes['Bank.js']:
        raise ValueError('Expected the linked source gallery for the sealed build')
    records = {}
    for folder in {p.parent for p in selected}:
        for path in folder.glob('*.json'):
            item = read(path)
            if 'atlas' in item:
                page = folder/item['atlas']['file']
                if page in records:
                    raise ValueError(('duplicate receipt', page.name))
                records[page] = path
    groups, auxiliary, taken = {}, {}, set()
    for page, name in sorted(selected.items()):
        path = records[page]
        row = read(path)
        actor, key, blob = row['actor'], row['key'], row['atlas']
        if digest(page) != blob['sha256'] or hashes[name] != blob['sha256']:
            raise ValueError(('changed page', name))
        if not row['frames'] or row.get('partial'):
            raise ValueError(('incomplete take', name))
        if actor == 'Effects' or row.get('floor_only'):
            auxiliary[actor+'/'+key] = dict(page=name, scope='effect or ground only')
            continue
        if any(len(r) != 6 for r in row['frames']):
            raise ValueError(('heading', actor, key))
        if actor == 'Radscorpion':
            # Its own renderer records the protected shell separately.
            errors = [read(path.parent/(str(i)+'-'+str(d)+'.json'))
                      for i in range(len(row['frames'])) for d in range(6)]
            if not all(x['protected'] > 0 and 0 <= x['head_local'] < 2e-7 for x in errors):
                raise ValueError('protected shell')
            auxiliary[actor+'/'+key] = dict(page=name, samples=len(errors),
                max_local=max(x['head_local'] for x in errors), scope='native shell')
            continue
        proof = guard(row)
        if proof['protected'] <= 0 or not proof['immutable'] or not proof['textures']:
            raise ValueError(('incomplete guard', actor))
        part = groups.setdefault(actor, dict(guard=proof, guide=False, takes=[]))
        if part['guard'] != proof:
            raise ValueError(('source changed between poses', actor, key))
        guide = guides/(actor+'-guard.json')
        if actor in ('Vault', 'Combat', 'Leather', 'Jacket', 'Metal', 'Peasant', 'T51b') and not guide.is_file():
            raise FileNotFoundError(guide)
        if guide.is_file() and not part['guide']:
            base = read(guide)
            if any(proof[k] != base[k] for k in proof):
                raise ValueError(('guide changed', actor))
            part['guide'] = True
        n = len(row['frames'])
        if len(row['samples']) != n or len(row['clock']['ms']) != n:
            raise ValueError(('sample count', actor, key))
        if not (0 <= row['head_local'] < 1e-10 and 0 <= row['head_raster'] < 6e-7):
            raise ValueError(('head lock', actor, key))
        for sample in row['samples']:
            for space in ('local', 'raster'):
                if not 0 <= sample[space] <= row['head_' + space] + 1e-12:
                    raise ValueError(('head sample', actor, key, space))
        if (actor, key) in taken:
            raise ValueError(('ambiguous registration', actor, key))
        taken.add((actor, key))
        part['takes'].append(dict(key=key, batch=page.parent.parent.name,
                                  frames=n, page=name, receipt=digest(path),
                                  local_m=row['head_local'], raster_m=row['head_raster'],
                                  lowest_m=row.get('minimum')))
    return dict(actors=groups, auxiliary=auxiliary, pages=len(selected))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for label in ('bakes', 'gallery', 'receipt', 'guides', 'output'):
        parser.add_argument(label, type=Path)
    args = parser.parse_args()
    report = audit(args.bakes.resolve(), args.gallery, args.receipt, args.guides)
    with args.output.open('x') as out:
        json.dump(report, out, indent=1)
    print(report['pages'], 'local pages,', len(report['actors']), 'performers,',
          len(report['auxiliary']), 'separately accounted pages')
