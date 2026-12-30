"""Build a private delta for all modeled rifle pages on an installed M01.

Read the game registries, never a directory glob or a review registry. Leave
unarmed and other weapon rectangles intact, including mixed recovery pages.
The caller supplies validated plate and body-stencil exports and a NEW folder.
The game's immutable original sprite bridges have no separate 3D attachment.
"""
from collections import defaultdict
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import struct
import zlib

from PIL import Image
from native_rifle import data, pack
from style_index import fields, plain
from stage_guard import writable

FAMILY = 'huntingRifle'
PREFIX = FAMILY + '/'
TAKES = 'window.actorTakes=registeredTakes('
FIELD = 'window.fieldMotion=fieldClips('


def lookup(text, tag):
    start = text.index(tag) + len(tag)
    value, end = json.JSONDecoder().raw_decode(text, start)
    return value, (start, end)


def splice(text, edits):
    for (start, end), replacement in sorted(edits, reverse=True):
        text = text[:start] + replacement + text[end:]
    return text


def image(source):
    with Image.open(source) as im:
        return im.convert('RGBA')


def tile(page, cell):
    x, y, w, h = cell['rect']
    if x < 0 or y < 0 or x+w > page.width or y+h > page.height:
        raise ValueError('Out of bounds source')
    return page.crop((x, y, x+w, y+h))


def plate(bank, actor, key):
    path = bank / actor / (key.replace('/', '-')+'.json')
    rec = json.loads(path.read_bytes())
    file = path.with_suffix('.webp')
    if hashlib.sha256(file.read_bytes()).hexdigest() != rec['atlas']['sha256']:
        raise ValueError('Different plate '+str(path))
    rows = rec['frames']
    if any(len(row) != 6 for row in rows):
        raise ValueError('Incomplete headings')
    return image(file), rows


def native(text, target, bank, out):
    sheets, tracks = [data(text, key)[0] for key in ('humanSheets', 'runSheets')]
    if any(Path(p).is_absolute() or ".." in Path(p).parts for p in [*sheets, *tracks]):
        raise ValueError("Expected only relative page paths")
    tables = [data(text, key) for key in ('humanFrames', 'runCells', 'humanLayers')]
    (frames, _), (run, _), (layers, _) = tables
    report = {}
    for actor, motions in frames.items():
        pages = [i for i, name in enumerate(sheets)
                 if name.startswith('art/human/'+actor+'-'+FAMILY+'-')]
        strides = [i for i, name in enumerate(tracks)
                   if name.startswith('art/run/'+actor+'-'+FAMILY+'-')]
        if not pages or not strides:
            raise ValueError('Missing native pages for '+actor)
        for registry, ids in ((frames, pages), (run, strides)):
            for owner, book in registry.items():
                for action, rows in book.items():
                    if actor == owner and action.split('/')[0] == FAMILY:
                        continue
                    if any(cell[0] in ids for row in rows for cell in row):
                        raise ValueError('Non-rifle cell on dedicated page')
        bodies, runs, aux, errors = [], [], [], []
        group = {k: v for k, v in motions.items() if k.startswith(PREFIX)}
        group[PREFIX+'Run'] = run[actor][FAMILY]
        for key, rows in group.items():
            page, sample = plate(bank, actor, key)
            bucket = runs if key.endswith('/Run') else bodies
            for i, (row, samples) in enumerate(zip(rows, sample, strict=True)):
                pose = key+':'+str(i)
                for d, (cell, src) in enumerate(zip(row, samples, strict=True)):
                    ppm = 191.25 if actor == 'Vault' else 123 if actor == 'T51b' else 127.5
                    if src['ppm'] != ppm:
                        raise ValueError('Density mismatch')
                    cell[5:7] = src['origin']
                    bucket.append((cell, tile(page, src)))
                    marker = src['joints'].get('muzzle')
                    if bool(marker) != (len(cell) >= 9):
                        raise ValueError('Missing or added muzzle marker')
                    if marker:
                        ratio = 1.5 if actor == 'Vault' else 1
                        errors.append(math.dist(cell[7:9], [x/ratio for x in marker]))
                    for layer in ('light', 'shadow'):
                        dest = layers[actor][layer+'s'].get(pose)
                        if layer == 'light' and (layer in src) != (dest is not None):
                            raise ValueError('Different light schedule')
                        if dest is not None:
                            part = src[layer]
                            dest[d][5:7] = part['origin']
                            aux.append((dest[d], tile(page, part)))
        if max(errors) > .016:
            raise ValueError((actor, 'Muzzle moved', max(errors)))
        if actor == 'Vault':
            pack(bodies, pages[:2], sheets, out)
            pack(aux, pages[2:], sheets, out)
        else:
            # Mixed sheets also carry legacy effects and other classes.
            # Migrate the rifle entries only, preserving every other crop.
            pack(bodies+aux, pages, sheets, out)
        pack(runs, strides, tracks, out)
        report[actor] = dict(body=len(bodies), run=len(runs), layers=len(aux),
                             markers=len(errors), max_error=max(errors))
    book = '{\n' + ',\n'.join(plain(k)+':'+plain(v) for k, v in frames.items())+'\n}'
    target.write_text(splice(text, [(span, book if item is frames else plain(item))
                                    for item, span in tables]))
    return report


def overlays(text, target, bank, residents, out):
    actions, pos = lookup(text, TAKES)
    field, loc = lookup(text, FIELD)
    grouped = defaultdict(list)
    retained = set()
    for table, folder in ((actions, bank), (field['cast'], residents)):
        for actor, motions in table.items():
            for key, rec in motions.items():
                if 'src' not in rec:
                    continue
                name = rec['src']
                if not key.startswith(PREFIX) or '/ref-' in name:
                    retained.add(name)
                    continue
                if not name.startswith('art/takes/') or '..' in Path(name).parts:
                    raise ValueError(name)
                label = Path(name).parent.name if table is not actions else actor
                grouped[name].append((folder, label, key, rec))
    if grouped.keys() & retained:
        raise ValueError('Mixed ownership of take')
    counts = {}
    for name, batch in grouped.items():
        images = []
        for folder, actor, key, rec in batch:
            page, sample = plate(folder, actor, key)
            for row, samples in zip(rec['frames'], sample, strict=True):
                for pair, src in zip(row, samples, strict=True):
                    for dest, part in zip(pair, (src, src['shadow']), strict=True):
                        if dest[6] != part['ppm']:
                            raise ValueError('Overlay density changed')
                        dest[4:6] = part['origin']
                        images.append((dest, tile(page, part)))
        # Pack in the same coordinate convention as native pages, then
        # remove the temporary page slot for single-WebP take references.
        for dest, _ in images:
            dest.insert(0, 0)
        pack(images, [0], [name], out)
        for dest, _ in images:
            del dest[0]
        with Image.open(out/name) as im:
            for _, _, _, rec in batch:
                rec['size'] = list(im.size)
        counts[name] = len(images)//2
    target.write_text(splice(text, [(pos, plain(actions)), (loc, plain(field))]))
    return counts


def appearance(text, target, masks):
    catalog = fields(text)
    encoded = catalog['identitySpans']
    raw = bytearray(zlib.decompress(base64.b64decode(encoded)))
    index = catalog['identityIndex']
    before = plain(index)
    count = 0
    for actor, book in index.items():
        records = {}
        for pose, row in book.items():
            key = pose.removeprefix('@')
            if not key.startswith(PREFIX):
                continue
            if key not in records:
                name = key.split(':')[0].split('/')[1]
                records.update(json.loads((masks/actor/(name+'.json')).read_bytes()))
            for d, payload in enumerate(records[key]):
                blob = base64.b64decode(payload)
                if struct.unpack_from('<H', blob, 4)[0] != (765 if actor == 'Vault' else 510):
                    raise ValueError('Different body scale')
                row[2*d+1] = len(raw)
                raw.extend(blob)
                count += 1
    if text.count(before) != 1 or not count:
        raise ValueError('Unexpected appearance registry')
    updated = base64.b64encode(zlib.compress(raw, 7)).decode()
    target.write_text(text.replace(before, plain(index)).replace(encoded, updated))
    return count


def install(src, bank, residents, masks, out):
    if out.resolve().is_relative_to(src.resolve()):
        raise ValueError('Use a new private output directory')
    writable(out).mkdir()
    (out/'engine').mkdir()
    result = {}
    for name, func, args in (
        ('frames', native, (bank, out)),
        ('male', overlays, (bank, residents, out)),
        ('identity-data', appearance, (masks,)),
    ):
        relative = 'engine/'+name+'.js'
        result[name] = func((src/relative).read_text(), out/relative, *args)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('source', 'bank', 'residents', 'masks', 'output'):
        parser.add_argument(arg, type=Path)
    a = parser.parse_args()
    print(json.dumps(install(a.source, a.bank, a.residents, a.masks, a.output)))
