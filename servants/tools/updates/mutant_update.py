"""Build the reviewed 109 layer over a verified, frame-calibrated M01."""
import argparse
import io
import json
import sys
import zipfile
from pathlib import Path

from PIL import Image

from complete import ROOT, SUMS, digest, inventory, require, source
from encounters import emit, git

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from stage_guard import writable

BASE = '79427a5d8f657122391af3167691277b87e51de8'
TITLE = 'A08-109'
ART = 'servants/art/restored/'
ADAPTIVE = {4, 5, 6, 7, 8, 10, 11, 40}
MANIFESTS = (
    '17ac0bbeb1a9e97b6f82a9a1450622ea2759ff22689cf45403fd22677e6134be',
    'bb5aaad5673e8fa338b8b8ced6180a243a8d67370aa98e9eb887359b94023322',
    '39055914ab250a6d0377b33e6063d96e63b3dc1474b1a50e41d7548d3e25815a',
)


def reader(root, lock):
    raw = (root/SUMS).read_bytes()
    require(digest(raw) == lock, 'Unexpected production manifest')
    sums = inventory(raw)

    def read(name):
        data = (root/'pages'/name).read_bytes()
        require(sums.get('./pages/'+name) == digest(data), name)
        return data
    return read


def walk(read, files):
    pages, cells = [], [[None]*120 for _ in range(6)]
    for i in range(12):
        stem = 'held' if not i else f'step{i:02d}'
        row = json.loads(read(stem+'.json'))
        name = stem+'.webp'
        data = read(name)
        require(digest(data) == row['sha256'], name)
        url = 'walk109/'+name
        files[ART+url] = data
        with Image.open(io.BytesIO(data)) as im:
            pages.append(dict(url=url, width=im.width, height=im.height, bytes=len(data)))
        require(list(map(len, row['frames'])) == [10]*6, name)
        for d, line in enumerate(row['frames']):
            for k, frame in enumerate(line):
                cells[d][12*k+i] = [i, *frame]
    return dict(pages=pages, cells=cells)


def register(rows, inputs, files):
    motion, standard, combat = [reader(p, h) for p, h in zip(inputs, MANIFESTS)]
    require(len(rows) == len({r['block'] for r in rows}) == 39, 'Expected full 109 bank')
    for old in rows:
        b = old['block']
        read = combat if b in ADAPTIVE else standard
        row = json.loads(read(f'109-{b}.json'))
        require(all(old[k] == row[k] for k in ('sid', 'block', 'group', 'name', 'page', 'contact')), b)
        data = read(row['page'])
        require(row['sha256'] == digest(data) and row['profile']['passes'] == 1, b)
        require(row['profile']['material'] == '109.R07.v1', b)
        count = list(map(len, old['frames']))
        if b in ADAPTIVE:
            times = row['times']
            require(times == sorted(set(times)) and count == [row['keys']]*6, b)
            require(set(range(row['keys'])) <= set(times), b)
            old.update(times=times, keys=row['keys'])
            count = [len(times)]*6
        require(list(map(len, row['frames'])) == count, b)
        old.update({k: row[k] for k in ('frames', 'width', 'height')})
        files[ART+row['page']] = data
        if b == 1:
            old['walk'] = walk(motion, files)


def overlay(base, inputs):
    files = {}
    sums = inventory((base/SUMS).read_bytes())
    paths = ['engine/'+n+'.js' for n in ('male', 'rat', 'city', 'dog', 'modules', 'world_scroll')]
    paths += ['mapper/'+n for n in ('runtime.js', 'residents.mjs', 'sheets.mjs',
                                     'road_models.mjs', 'restored.mjs')]
    for path in paths:
        name = 'servants/'+path
        packed = (base/name).read_bytes()
        require(digest(packed) == sums[name], name)
        old, new = source(BASE, name), (ROOT/name).read_bytes()
        if path in ('mapper/restored.mjs', 'mapper/road_models.mjs'):
            line = next(s for s in old.splitlines() if s.startswith(b'const installed = '))
            existing = next(s for s in packed.splitlines() if s.startswith(b'const installed = '))
            require(old.replace(line, existing) == packed and new.count(line) == 1, name)
            if path == 'mapper/restored.mjs':
                banks = json.loads(existing.split(b' = ', 1)[1])
                register(banks['SuperMutant'], inputs, files)
                existing = b'const installed = '+json.dumps(banks, separators=(',', ':')).encode()
            files[name] = new.replace(line, existing)
        else:
            require(packed.startswith(old), 'Reconcile packed source '+name)
            files[name] = new+packed[len(old):]
    # Later private banks append their own data to these functions.
    name = 'servants/engine/male.js'
    for path in ('servants/tools/aftermath/cast.js', 'servants/tools/coverage/field.js'):
        before, after = source(BASE, path), (ROOT/path).read_bytes()
        lines = before.splitlines(keepends=True)
        updated = after.splitlines(keepends=True)
        start = next(i for i, (a, b) in enumerate(zip(lines, updated)) if a != b)
        tail = next(i for i, (a, b) in enumerate(zip(reversed(lines), reversed(updated))) if a != b)
        a = b''.join(lines[start-2:len(lines)-tail+2])
        b = b''.join(updated[start-2:len(updated)-tail+2])
        require(files[name].count(a) == 1, 'Reconcile appended '+path)
        files[name] = files[name].replace(a, b)
    for file in ('actor_layers.mjs', 'walk109.mjs'):
        name = 'servants/mapper/'+file
        files[name] = (ROOT/name).read_bytes()
    sums.update({k: digest(v) for k, v in files.items()})
    files[SUMS] = ''.join(f'{s}  {k}\n' for k, s in sorted(sums.items())).encode()
    return files


def archive(prior, base, starts, files, out, *, equipment=False):
    title = 'A08-109-R125' if equipment else TITLE
    previous = TITLE if equipment else 'A08-Restored'
    lock = ('5b098f91a1458d04be7d7dffaab0af5d381cfac86a5c59c6548c4e279f9397e2' if equipment
            else '14b5495423c9f0b6c4c03be38c107aa0b71f9769af3e14fcf128294bc5ff7bba')
    cumulative(prior, base, starts, files, out, title, previous, lock,
               'Includes restored actors, reviewed district art and the updated shadow and movement layers.\n')


def cumulative(prior, base, starts, files, out, title, previous, lock, description, *, mapper_pins=()):
    # Recover each earlier inventory exactly from the signed-off release's
    # rollback table. Never execute code from an archive or use it as game art.
    require(digest(prior.read_bytes()) == lock, 'Expected the reviewed '+previous+' archive')
    with zipfile.ZipFile(prior) as z:
        text = z.read(previous+'/Update.ps1').decode()
        plan = json.loads(text.split("@'")[1].split("'@")[0])
        raw = z.read(previous+'/Payload/'+SUMS)
    require(digest(raw) == plan['target'], 'Unexpected prior target')
    target = inventory(files[SUMS])
    versions, seen = {}, set()
    # SCALE04 updated the Linux launcher. Only an explicitly approved pair
    # may bridge a launcher revision. Keep Windows and every other pin fixed.
    pins = plan['verifiers'].copy()
    if mapper_pins:
        require(plan['verifiers']['WorldMapper'] in mapper_pins and
                target['WorldMapper'] in mapper_pins, 'Unapproved launcher')
        pins['WorldMapper'] = target['WorldMapper']

    def add(name, raw):
        if digest(raw) in seen:
            return
        before = inventory(raw)
        require(before.keys() <= target.keys(), 'Untracked removals from '+name)
        require(name not in versions, 'Duplicate label '+name)
        for key, value in plan['verifiers'].items():
            if key == 'WorldMapper' and mapper_pins:
                require(before[key] in mapper_pins, 'Unapproved starting launcher')
            else:
                require(before[key] == target[key] == value, 'Different verifier')
        for key, value in target.items():
            if before.get(key) != value and key not in files:
                data = (base/key).read_bytes()
                require(digest(data) == value, key)
                files[key] = data
        versions[name] = {SUMS: raw}
        seen.add(digest(raw))

    # Some earlier releases used a different line order. Only accept an
    # original manifest when both its byte hash and its entire table agree.
    originals = {}
    for root in starts:
        data = (root/SUMS).read_bytes()
        originals[digest(data)] = data
    for state in plan['states']:
        rows = inventory(raw)
        for item in state['changes']:
            if item['path'] != SUMS:
                rows[item['path']] = item['before']
        old = ''.join(f'{h}  {k}\n' for k, h in sorted(rows.items()) if h).encode()
        if digest(old) != state['inventory']:
            original = originals.get(state['inventory'])
            require(original and inventory(original) == inventory(old), state['name'])
            old = original
        add(state['name'], old)
    for root in [*starts, base]:
        add('M01-'+digest((root/SUMS).read_bytes())[:8], (root/SUMS).read_bytes())
    emit(pins, versions, files, git('rev-parse', 'HEAD'), out, title, description)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ('base', 'walk', 'palette', 'combat', 'output'):
        p.add_argument(arg, type=Path)
    p.add_argument('--prior', type=Path, help='Also emit one cumulative update from A08-Restored')
    p.add_argument('--start', action='append', default=[], type=Path, help='Additional verified M01 installation')
    a = p.parse_args()
    out = writable(a.output).resolve()
    require(not out.is_relative_to(ROOT) and not out.exists(), 'Choose fresh private output')
    files = overlay(a.base, (a.walk, a.palette, a.combat))
    for name, data in files.items():
        path = out/name
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open('xb') as f:
            f.write(data)
    print(len(files), digest(files[SUMS]))
    if a.prior:
        archive(a.prior, a.base, a.start, files, out)


if __name__ == '__main__':
    main()
