"""Bind reviewed static wall and prop finishes after calibration in a private stage."""
import argparse
import io
import json
from pathlib import Path

from PIL import Image, ImageChops
from apply_review import digest, replace
from frame_fit import validate_candidate


def paint_alias(original, parts, edge=None):
    """Invert normalized sheet-to-frame registrations onto a shared editor image."""
    w, h = original.size
    result = original.copy()
    for image, (left, top, width, height) in parts:
        if min(width, height) <= 0:
            raise ValueError('Invalid sheet mapping')
        x, y = round(-left*w/width), round(-top*h/height)
        tile = image.resize((round(w/width), round(h/height)), Image.Resampling.LANCZOS)
        mask = tile.getchannel('A')
        if edge:
            # Partial wall strips share only one interior edge with older paint.
            side, span = edge
            if (len(parts) != 1 or side not in ('left', 'right')
                    or not 2 <= span <= tile.width):
                raise ValueError('Invalid interior edge')
            ramp = Image.new('L', (tile.width, 1))
            for i in range(tile.width):
                distance = i if side == 'left' else tile.width - 1 - i
                q = min(1, distance / (span - 1))
                ramp.putpixel((i, 0), round(255 * q * q * (3 - 2 * q)))
            mask = ImageChops.multiply(mask, ramp.resize(tile.size))
        result.paste(tile, (x, y), mask)
    result.putalpha(original.getchannel('A'))
    return result


def source_binding(cell, row, approvals):
    """AR02 predates sheet layer and editor keys. Require a reviewed registration."""
    if cell['id'].startswith('D'):
        key = cell['id']
        pins = approvals.get('registrations', {})
        if (key not in pins or pins[key] != row.get('registration')
                or row.get('reviewPaint') or row.get('layer') != 'props'
                or cell.get('layer') != 'props'
                or cell.get('keys') != ([pins[key][0]] if pins[key] else [])):
            raise ValueError('Changed AR04 registration '+key)
    if 'layer' in cell and 'keys' in cell:
        return cell['layer'], cell['keys']
    key = cell['id']
    pins = approvals.get('registrations', {})
    if (not key.startswith('B') or key not in pins or row['layer'] != 'props'
            or 'layer' in cell or 'keys' in cell or pins[key] != row.get('registration')):
        raise ValueError('Unpinned legacy registration '+key)
    return 'props', [pins[key][0]] if pins[key] else []


def review_tags(key, row, aliases):
    tags = ['reviewed', key]
    # AR04 replaces the survey compositor's previous donor. Its tags may
    # govern cover, sound and light even when the footprint is unchanged.
    if key.startswith('D'):
        donor = aliases[row['registration'][0]] if row.get('registration') else row.get('extra')
        if donor:
            tags.extend([donor['id'], *donor['tags']])
    return tags


def stage_review(release, review, plan, stage, preview=False):
    cells = {c['id']: c for c in json.loads((release/'manifest.json').read_bytes())['cells']}
    approvals = json.loads(plan.read_bytes())
    sums = stage/'SHA256SUMS'
    index = 'kit/survey/pieces.json'
    catalog = 'kit/catalog.json'
    files = {s[66:]: s[:64] for s in sums.read_text().splitlines()}

    def checked(rel):
        data = (stage/rel).read_bytes()
        if digest(data) != files[rel]:
            raise ValueError('Unverified input '+rel)
        return data

    pieces = json.loads(checked(index))
    data = json.loads(checked(catalog))
    rows = {p['id']: p for p in pieces}
    aliases = {p['id']: p for p in data['pieces']}
    writes, changes, parts, seen = {}, {}, {}, {}
    for key, expected in approvals['cells'].items():
        c = cells[key]
        row = rows[c['editor_id']]
        layer, keys = source_binding(c, row, approvals)
        source = checked('kit/'+row['art'])
        raw = (review/(key+'.png')).read_bytes()
        paint = Image.open(io.BytesIO(raw)).convert('RGBA')
        base = Image.open(io.BytesIO(source)).convert('RGBA')
        size = validate_candidate(base, paint, expected)
        if (digest(source) != c['installed_original_sha256'] or c['frame_count'] != 1
                or layer not in ('props','walls') or c['direction'] or c['frame']):
            raise ValueError('Unsupported source '+key)
        name = 'registration-'+expected[:20]
        path = 'survey/coats/'+name+'.png'
        for alias in c['aliases']:
            if alias['kind'] != 'survey':
                continue
            p = rows[alias['key']]
            if (p['art'] != row['art'] or p.get('projectArt') != c['frm']
                    or p.get('loop') or p['pixels'] != c['native'] or p['layer'] != layer
                    or not {'turn-0','key-0'}.issubset(p['tags'])):
                continue
            if p['id'] in changes:
                raise ValueError('Repeated binding '+p['id'])
            p['reviewPaint'] = dict(id=name, art=path, thumb=path, pixels=list(size),
                                    rgbaSHA256=expected, tags=review_tags(key, p, aliases))
            changes[p['id']] = key
        if changes.get(c['editor_id']) != key:
            raise ValueError('Missing original '+key)
        writes['kit/'+path] = raw
        if row.get('registration'):
            target, rect = row['registration']
            if target in approvals['aliases'] and target in keys:
                parts.setdefault(target, []).append((paint, rect))

    for target, layers in parts.items():
        p = aliases[target]
        source = Image.open(io.BytesIO(checked('kit/'+p['art']))).convert('RGBA')
        if (p.get('reviewBase') or digest(source.tobytes()) != p['rgbaSHA256'] or list(source.size) != p['pixels']
                or p.get('loop') or p.get('projectArt')):
            raise ValueError('Alias changed '+target)
        result = paint_alias(source, layers, approvals.get('edges', {}).get(target))
        sha = digest(result.tobytes())
        seen[target] = sha
        if preview:
            result.save(preview/(target+'.png'))
            continue
        if sha != approvals['aliases'][target] or sha == p['rgbaSHA256']:
            raise ValueError('Unreviewed alias '+target)
        path = 'survey/coats/editor-'+sha[:20]+'.png'
        p['reviewBase'] = {k: p[k] for k in ('art','thumb','rgbaSHA256')}
        if p.get('frameFit'):
            fit = p['frameFit']
            if fit['image'] != p['art'] or fit['paint'] != p['rgbaSHA256']:
                raise ValueError('Stale calibration '+target)
            fit.update(image=path, paint=sha)
        p.update(art=path, thumb=path, rgbaSHA256=sha)
        buf = io.BytesIO()
        result.save(buf,format='PNG')
        writes['kit/'+path] = buf.getvalue()
    if not preview:
        if set(seen) != set(approvals['aliases']) or not changes:
            raise ValueError('Incomplete selection')
        for rel, raw in writes.items():
            if (stage/rel).exists() and (stage/rel).read_bytes() != raw:
                raise ValueError('Output conflict '+rel)
        for rel, obj in [(index,pieces),(catalog,data)]:
            writes[rel] = json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
        for rel, raw in writes.items():
            replace(stage/rel, raw)
            files[rel] = digest(raw)
        replace(sums, ''.join(f'{files[k]}  {k}\n' for k in sorted(files)).encode())
    return dict(survey=changes, aliases=seen)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('release','review','plan','stage'):
        parser.add_argument(arg,type=Path)
    parser.add_argument('--preview',type=Path)
    args = parser.parse_args()
    if args.preview:
        args.preview.mkdir()
    print(json.dumps(stage_review(**vars(args)),indent=2))
