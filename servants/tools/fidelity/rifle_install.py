"""Build a private delta for all modeled rifle, sidearm or SMG pages on an installed M01.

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


def native(text, target, bank, out, family=FAMILY):
    sheets, tracks = [data(text, key)[0] for key in ('humanSheets', 'runSheets')]
    if any(Path(p).is_absolute() or ".." in Path(p).parts for p in [*sheets, *tracks]):
        raise ValueError("Expected only relative page paths")
    tables = [data(text, key) for key in ('humanFrames', 'runCells', 'humanLayers')]
    (frames, _), (run, _), (layers, _) = tables
    report = {}
    for actor, motions in frames.items():
        pages = [i for i, name in enumerate(sheets)
                 if name.startswith('art/human/'+actor+'-'+family+'-')]
        strides = [i for i, name in enumerate(tracks)
                   if name.startswith('art/run/'+actor+'-'+family+'-')]
        if not pages or not strides:
            raise ValueError('Missing native pages for '+actor)
        for registry, ids in ((frames, pages), (run, strides)):
            for owner, book in registry.items():
                for action, rows in book.items():
                    if actor == owner and action.split('/')[0] == family:
                        continue
                    if any(cell[0] in ids for row in rows for cell in row):
                        raise ValueError('Foreign cell on dedicated page')
        bodies, runs, aux, errors = [], [], [], []
        group = {k: v for k, v in motions.items() if k.startswith(family+'/')}
        group[family+'/Run'] = run[actor][family]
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
                        if family in ('smg10', 'pistol'):
                            cell[7:9] = [round(x/ratio, 3) for x in marker]
                        errors.append(math.dist(cell[7:9], [x/ratio for x in marker]))
                    for layer in ('light', 'shadow'):
                        dest = layers[actor][layer+'s'].get(pose)
                        if layer == 'light' and (layer in src) != (dest is not None):
                            raise ValueError('Different light schedule')
                        if dest is not None:
                            part = src[layer]
                            dest[d][5:7] = part['origin']
                            aux.append((dest[d], tile(page, part)))
                            if family == 'pistol' and layer == 'light':
                                # .223 uses the same body and an independent flash.
                                other = layers[actor]['lights']['pistol223/'+pose.split('/', 1)[1]][d]
                                other[5:7] = src['light223']['origin']
                                aux.append((other, tile(page, src['light223'])))
        if max(errors) > .016:
            raise ValueError((actor, 'Muzzle moved', max(errors)))
        if actor == 'Vault' and family == FAMILY:
            pack(bodies, pages[:2], sheets, out)
            pack(aux, pages[2:], sheets, out)
        else:
            # Mixed sheets also carry legacy effects and other classes.
            # Migrate family entries only, preserving every other crop.
            pack(bodies+aux, pages, sheets, out)
        pack(runs, strides, tracks, out)
        if family == 'pistol':
            # The two inventory aliases are separate registry slots backed by
            # the same installed WebP. Keep their IDs and per-item metadata.
            for alias in ('pistol223', 'plasmaPistol'):
                for key, rows in group.items():
                    running = key.endswith('/Run')
                    paths = tracks if running else sheets
                    if not running and alias+key[len(family):] not in motions:
                        if key != "pistol/React":
                            raise ValueError("Missing sidearm alias")
                        continue
                    other = run[actor][alias] if running else motions[alias+key[len(family):]]
                    for source, dest in zip(rows, other, strict=True):
                        for cell, copy in zip(source, dest, strict=True):
                            if len(cell) != len(copy):
                                raise ValueError('Sidearm alias schema mismatch')
                            name = paths[cell[0]].replace('-pistol-', '-'+alias+'-')
                            copy[:9] = [paths.index(name), *cell[1:9]]
        report[actor] = dict(body=len(bodies), run=len(runs), layers=len(aux),
                             markers=len(errors), max_error=max(errors))
    book = '{\n' + ',\n'.join(plain(k)+':'+plain(v) for k, v in frames.items())+'\n}'
    target.write_text(splice(text, [(span, book if item is frames else plain(item))
                                    for item, span in tables]))
    return report


def overlays(text, target, bank, residents, out, family=FAMILY):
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
                if not key.startswith(family+'/') or '/ref-' in name:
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
            if family in ('smg10', 'pistol') and 'point' in rec:
                cells = json.loads((folder/actor/(key.replace('/', '-')+'.json')).read_bytes())
                points = cells['points']
                for old, new in zip(rec['point'], points, strict=True):
                    if bool(old) != bool(new) or (new and len(new) != 6):
                        raise ValueError('Resident socket coverage changed')
                rec['point'] = points
            for row, samples in zip(rec['frames'], sample, strict=True):
                for pair, src in zip(row, samples, strict=True):
                    parts = [src, src['shadow']]
                    if family in ('smg10', 'pistol') and 'light' in src:
                        if len(pair) != 4 or len(pair[3]) != 2:
                            raise ValueError('Different shot schedule')
                        parts.append(src['light'])
                        pair[3] = src['joints']['muzzle']
                    for dest, part in zip(pair[:len(parts)] if len(parts)==3 else pair, parts, strict=True):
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
        counts[name] = sum(len(rec['frames'])*6 for *_, rec in batch)
    target.write_text(splice(text, [(pos, plain(actions)), (loc, plain(field))]))
    return counts


def appearance(text, target, masks, family=FAMILY):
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
            if family == 'pistol' and key.startswith(('pistol223/', 'plasmaPistol/')):
                key = 'pistol/'+key.split('/', 1)[1]
            if not key.startswith(family+'/'):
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


def install(src, bank, residents, masks, out, family=FAMILY):
    if family not in (FAMILY, 'smg10', 'pistol'):
        raise ValueError('Unsupported family')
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
        result[name] = func((src/relative).read_text(), out/relative, *args, family)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('source', 'bank', 'residents', 'masks', 'output'):
        parser.add_argument(arg, type=Path)
    parser.add_argument('--family', choices=[FAMILY, 'smg10', 'pistol'], default=FAMILY)
    a = parser.parse_args()
    print(json.dumps(install(a.source, a.bank, a.residents, a.masks, a.output, a.family)))
