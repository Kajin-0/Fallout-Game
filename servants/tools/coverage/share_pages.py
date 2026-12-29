"""Losslessly share equal cuts between takes always decoded together.

Only called on a newly assembled private view. The original bakes and the
individual JSON receipts remain authoritative. Never combine different rigs,
weapon families, optional layers or native game pages.
"""
from collections import defaultdict
from hashlib import sha256
from itertools import combinations
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from stage_guard import retire_link, writable
import io
import json
import math
import re

from PIL import Image

PREFIX = 'window.actorTakes=registeredTakes('
MARGIN = 4
LIMIT = 3200
MAX_PIXELS = 9_600_000


def digest(blob):
    return sha256(blob).hexdigest()


def require(ok, why):
    if not ok:
        raise ValueError(why)


def tiles(take):
    for row in take['frames']:
        require(len(row) == 6, 'Incomplete view')
        for frame in row:
            require(2 <= len(frame) <= 4, 'Separate effect layer')
            for tile in frame[:3]:
                if tile is not None:
                    require(len(tile) == 7, 'Unexpected registration')
                    yield tile


def pixels(page, tile):
    x, y, w, h = tile[:4]
    require(min(x, y) >= MARGIN and min(w, h) > 0 and
            x+w+MARGIN <= page.width and y+h+MARGIN <= page.height, 'Clipped margin')
    return page.crop((x-MARGIN, y-MARGIN, x+w+MARGIN, y+h+MARGIN))


def samples(folder, takes, receipts):
    images, keys = {}, {}
    for key, take in takes.items():
        name = take['src']
        raw = (folder/name).read_bytes()
        require(digest(raw) == receipts[name]['sha256'], 'Damaged original')
        with Image.open(io.BytesIO(raw)) as page:
            require(list(page.size) == take['size'] and page.mode == 'RGBA', 'Wrong source')
            local = {}
            refs = []
            for tile in tiles(take):
                rect = tuple(tile[:4])
                if rect not in local:
                    crop = pixels(page, tile)
                    tag = (*crop.size, digest(crop.tobytes()))
                    if tag in images:
                        require(images[tag].tobytes() == crop.tobytes(), 'Unequal cuts')
                    else:
                        images[tag] = crop
                    local[rect] = tag
                refs.append(local[rect])
            keys[key] = refs
    return images, keys


def layout(cuts):
    # Keep the four transparent pixels from all four edges. Existing
    # WebP receipts use exact RGBA, including RGB behind zero alpha.
    best = None
    ordered = sorted(cuts, key=lambda v: (-v[1], -v[0], v[2]))
    for width in range(max(1536, max(v[0] for v in ordered)), LIMIT+1, 128):
        lines = []
        positions = {}
        height = 0
        for cut in ordered:
            w, h, _ = cut
            line = next((r for r in lines if r[0]+w <= width), None)
            if line is None:
                line = [0, height]
                lines.append(line)
                height += h
            positions[cut] = [line[0]+MARGIN, line[1]+MARGIN]
            line[0] += w
        actual = max(r[0] for r in lines)
        cost = actual*height
        if height <= LIMIT and cost <= MAX_PIXELS and (not best or cost < best[0]):
            best = (cost, (actual, height), positions)
    return best


def groups(takes, keys):
    # Choose high-overlap pairs first. A group of unrelated actions is
    # never beneficial just because it happens to fit on one page.
    parts = {(k,): set(v) for k, v in keys.items()}
    area = lambda cuts: sum(w*h for w,h,_ in cuts)
    while True:
        choices = []
        for a, b in combinations(parts, 2):
            together = parts[a] | parts[b]
            if area(together) > MAX_PIXELS:
                continue
            common = area(parts[a] & parts[b])
            if common >= 100_000:
                choices.append((common, a, b))
        for _, a, b in sorted(choices, reverse=True):
            if layout(parts[a] | parts[b]):
                parts[tuple(sorted(a+b))] = parts.pop(a) | parts.pop(b)
                break
        else:
            break
    for names, cuts in sorted(parts.items()):
        if len(names) < 2:
            continue
        size, shape, positions = layout(cuts)
        if size < sum(math.prod(takes[k]['size']) for k in names):
            yield names, shape, positions


def encode(images, shape, positions):
    canvas = Image.new('RGBA', shape)
    for tag, (x, y) in positions.items():
        canvas.paste(images[tag], (x-MARGIN, y-MARGIN))
    buffer = io.BytesIO()
    canvas.save(buffer, 'WEBP', lossless=True, method=1, exact=True)
    return buffer.getvalue()


def plan(folder, registry, receipts):
    for actor, bank in registry.items():
        families = defaultdict(dict)
        for key, take in bank.items():
            if take.get('native') or 'flight' in take or 'ventLength' in take:
                continue
            family = key.split('/')[0]
            if family == 'free':
                continue
            require(re.fullmatch(r'[A-Za-z0-9]+', actor) and re.fullmatch(r'[A-Za-z0-9]+', family)
                    and re.fullmatch(r'art/takes/'+actor+r'/[A-Za-z0-9_-]+[.]webp', take['src']),
                    'Invalid destination')
            families[family][key] = take
        for family, takes in families.items():
            images, keys = samples(folder, takes, receipts)
            for names, shape, positions in groups(takes, keys):
                prior = {k:takes[k]['src'] for k in names}
                original = sum(math.prod(takes[k]['size']) for k in names)
                lengths = sum((folder/name).stat().st_size for name in prior.values())
                blob = encode(images, shape, positions)
                if len(blob) >= lengths:
                    continue
                fingerprint = digest(blob)
                path = 'art/takes/'+actor+'/shared-'+family+'-'+fingerprint[:16]+'.webp'
                count = 0
                with Image.open(io.BytesIO(blob)) as check:
                    require(check.mode == 'RGBA' and check.size == shape, 'Unexpected page')
                    for k in names:
                        for tile, tag in zip(tiles(takes[k]), keys[k], strict=True):
                            # Leave the size, origin, scale, exposure and all
                            # event and prop markers untouched.
                            tile[:2] = positions[tag]
                            require(pixels(check, tile).tobytes() == images[tag].tobytes(),
                                    'Packed cut or border changed')
                            count += 1
                        takes[k].update(src=path, size=list(shape))
                yield path, blob, dict(actor=actor, family=family, sources=prior,
                    sha256=fingerprint, layers=count, unique=len(positions), before=lengths,
                    after=len(blob), pixels=[original, math.prod(shape)])


def registry(text):
    start = text.index(PREFIX) + len(PREFIX)
    data, end = json.JSONDecoder().raw_decode(text, start)
    require(text.count(PREFIX) == 1 and text[end] == ',', 'Unknown registry boundary')
    return data, start, end


def compact(dest):
    """Finish a fresh create_view build. Never rewrite any linked source."""
    folder = writable(dest)/'servants'
    info, runtime = dest/'build.json', folder/'engine/male.js'
    for p in (info, runtime):
        require(p == p.resolve() and p.stat().st_nlink == 1, 'Expected a fresh stage')
    record = json.loads(info.read_bytes())
    text = runtime.read_text()
    require(digest(text.encode()) == record['runtime'] and 'coverage' in record
            and 'sfx' in record and 'shared' not in record, 'Unverified stage')
    data, start, end = registry(text)
    files, removed, changes = dict(record['takes']), {}, {}
    for path, blob, row in plan(folder, data, record['takes']):
        output = folder/path
        require(output.parent.resolve() == output.parent and path not in files, 'Unsafe destination')
        with output.open('xb') as stream:
            stream.write(blob)
        require(digest(output.read_bytes()) == row['sha256'], 'Incomplete page')
        for name in row['sources'].values():
            original = folder/name
            require(original.parent == output.parent and original.is_symlink()
                    and name not in removed, 'Expected one link per registered take')
            removed[name] = files.pop(name)
        changes[path] = row
        files[path] = dict(sha256=row['sha256'], revision=row['sha256'],
                           receipt=digest(json.dumps(row, sort_keys=True).encode()))
        print(row['actor'], row['family'], len(row['sources']), row['before']-row['after'],
              'bytes saved', flush=True)
    require(changes, 'No eligible shared plates')
    body = json.dumps(data, separators=(',', ':'), allow_nan=False)
    code = text[:start]+body+text[end:]
    for key in removed:
        require(key not in code, 'Another registry still uses this page')
    record['shared'] = dict(version=digest(Path(__file__).read_bytes()), inputs=removed,
                            pages=changes, uncompressed_registry=record['runtime'])
    record['takes'] = files
    record['runtime'] = digest(code.encode())
    runtime.write_text(code)
    info.write_text(json.dumps(record, indent=1)+'\n')
    for key in removed:
        retire_link(folder, folder/key)  # Drop only staging links created by this build.
