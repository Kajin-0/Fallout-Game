"""Build private 109 action and distance pages from the approved registered cells."""
import argparse
import json
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from PIL import Image

from atlas109 import BORDER, LIMIT, crop, pack
from complete import ROOT, SUMS, digest, dos, inventory, launcher, require
from mutant_update import ART, writable

SOURCE = '4173a299fa928541f120faa91a0f78d544ce0fd68a6c1a8e63261a34e5116a77'
BASE = '5c332bae4cb094066afe57ada420ea9670c5ffc425663ba517539b49e24d2bad'
PRIOR = 'd3b624fa756c28a22d9615e7442c238fe806fcba703dc8713ec123e37ec27fc5'
CAST = 'servants/mapper/restored.mjs'
SLOT = '/* private restored clips */ null'
TITLE = 'M01-SK01'
DOWNTOWN = '487e860753d0fdcc7f94f9b8a641db3768eae3f8856b459707b40063102292a9'
CITY_FILES = ('servants/data/dialogs.js', 'servants/engine/modules.js',
              'servants/mapper/frontier/districts/citizens.mjs',
              'servants/mapper/frontier/districts/everyday.mjs',
              'servants/mapper/frontier/districts/municipal.mjs')
WALK = 101


def check_cell(image, registration):
    w, h, px, py = registration
    require(image.size == (w, h) and all(type(k) is int for k in registration),
            'Signed registration or dimensions missing')
    box = image.getbbox()
    require(box is not None, 'Empty exposure')
    return box


def encode(canvas, method):
    buf = BytesIO()
    canvas.save(buf, 'WEBP', lossless=True, exact=True, method=method, quality=95)
    return buf.getvalue()


def assemble(entries, optimize=True):
    """Reserve transparent filter taps around alpha, retaining logical bounds for rounding."""
    indices, slots, unique, boxes = {}, [], [], []
    trim = 0
    for im, frame in entries:
        l, t, r, b = check_cell(im, frame)
        key = im.size, digest(im.tobytes())
        if optimize and key in indices:
            slots.append(indices[key])
            continue
        slots.append(len(unique))
        indices[key] = len(unique)
        # The engine rounds the registered anchor before scaling. Keep the entire
        # logical rectangle and use existing empty margins as part of the guard.
        dx, dy = (max(0, BORDER-l), max(0, BORDER-t)) if optimize else (BORDER, BORDER)
        boxes.append((dx+max(im.width, r+BORDER), dy+max(im.height, b+BORDER))
                     if optimize else (im.width+2*BORDER, im.height+2*BORDER))
        unique.append((im, dx, dy))
        trim += (r-l+2*BORDER)*(b-t+2*BORDER)
    size, offsets = pack(boxes)
    canvas = Image.new('RGBA', size)
    for k, ((im, dx, dy), (x, y)) in enumerate(zip(unique, offsets)):
        offsets[k] = x+dx, y+dy
        canvas.paste(im, offsets[k])
    frames = [[*offsets[i], *reg] for i, (_, reg) in zip(slots, entries, strict=True)]
    return canvas, frames, dict(unique=len(unique), tightPixels=trim)


def verify_page(entries, frames, payload, size):
    page = Image.open(BytesIO(payload)).convert('RGBA')
    require(page.size == size and max(size) <= LIMIT, 'Invalid texture dimensions')
    for (original, reg), frame in zip(entries, frames, strict=True):
        require(frame[2:] == reg, 'Registration changed')
        require(crop(page, frame).tobytes() == original.tobytes(), 'Changed RGBA')
        l, t, r, b = original.getbbox()
        x, y = frame[:2]
        require(min(x+l, y+t, page.width-x-r, page.height-y-b) >= BORDER, 'Atlas edge')
        region = page.crop((x+l-BORDER, y+t-BORDER, x+r+BORDER, y+b+BORDER))
        require(region.getbbox() == (BORDER, BORDER, region.width-BORDER, region.height-BORDER),
                'Filter margin contaminated')


def build_page(job):
    root, hashes, block, start, records = job
    entries = []
    for d in range(6):
        for at, rec in enumerate(records, start):
            require((rec['b'], rec['i'], len(rec['pins'])) == (block, at, 6), 'Phase mismatch')
            path = f'cells/{block}-{at}-{d}.png'
            data = (root/path).read_bytes()
            require(digest(data) == hashes['./'+path], path)
            entries.append((Image.open(BytesIO(data)).convert('RGBA'), rec['pins'][d]))
    page, frames, stats = assemble(entries)
    payload = encode(page, 6)
    verify_page(entries, frames, payload, page.size)
    name = f'109-{block}-{start}-{digest(payload)[:20]}.webp'
    step = len(records)
    lines = [frames[i:i+step] for i in range(0, len(frames), step)]
    stats.update(block=block, first=start, cells=len(entries), page=name,
                 width=page.width, height=page.height, bytes=len(payload))
    return stats, lines, payload


def overlay(base, root, workers):
    sums = (base/SUMS).read_bytes()
    require(digest(sums) == BASE, 'Expected calibrated J11 installation')
    table = inventory(sums)
    index = (root/SUMS).read_bytes()
    require(digest(index) == SOURCE, 'Unexpected selection')
    hashes = inventory(index)
    data = (root/'cells.jsonl').read_bytes()
    require(digest(data) == hashes['./cells.jsonl'], 'Registration mismatch')
    refs = {}
    for row in map(json.loads, data.splitlines()):
        refs.setdefault(row['b'], []).append(row)
    old = (base/CAST).read_bytes()
    require(digest(old) == table[CAST], 'Damaged roster')
    value = old.decode().split('const installed = ', 1)[1].splitlines()[0]
    cast = json.loads(value)
    code = (ROOT/CAST).read_text()
    require(code.count(SLOT) == 1 and code.replace(SLOT, value).encode() == old,
            'Reconcile roster code before staging')
    banks = {r['block']: r for r in cast['SuperMutant']}
    require(len(banks) == len(cast['SuperMutant']) == 43 and
            set(refs) == set(banks) | {WALK}, 'Action set changed')
    jobs = []
    for b, records in refs.items():
        cells = banks[1]['walk']['cells'] if b == WALK else banks[b]['frames']
        require(len(cells) == 6 and all(len(line) == len(records) for line in cells),
                'Missing exposure')
        width = 30 if b == WALK else len(records)
        for i in range(0, len(records), width):
            jobs.append((root, hashes, b, i, records[i:i+width]))
    files, report, pages, walk = {}, [], [], [[] for _ in range(6)]
    with ProcessPoolExecutor(max_workers=workers) as pool:
        for info, lines, blob in pool.map(build_page, jobs):
            b, name = info['block'], info['page']
            require(ART+name not in table, 'Existing atlas path')
            table[ART+name] = digest(blob)
            files[ART+name] = blob
            report.append(info)
            if b == WALK:
                for line, frames in zip(walk, lines, strict=True):
                    line.extend([[len(pages), *frame] for frame in frames])
                pages.append(dict(url=name, width=info['width'], height=info['height'],
                                  bytes=len(blob)))
            else:
                banks[b].update(page=name, width=info['width'], height=info['height'],
                                sha256=digest(blob), frames=lines)
            print(name, info['cells'], info['bytes'], flush=True)
    require(sum(r['cells'] for r in report) == 6216 and all(len(v) == 120 for v in walk),
            'Incomplete build')
    banks[1]['walk'] = dict(pages=pages, cells=walk)
    files[CAST] = code.replace(SLOT, json.dumps(cast, separators=(',', ':'))).encode()
    table[CAST] = digest(files[CAST])
    files[SUMS] = ''.join(f'{h}  {k}\n' for k, h in sorted(table.items())).encode()
    return files, report


def downtown(base, files):
    """Check the concurrent installed state before putting it into the same update."""
    source = (base/SUMS).read_bytes()
    require(digest(source) == BASE, 'Expected J11')
    before = inventory(source)
    city = {path: (ROOT/path).read_bytes() for path in CITY_FILES}
    additions = {path: digest(raw) for path, raw in city.items()}

    def updated(table):
        return ''.join(f'{h}  {k}\n' for k, h in sorted({**table, **additions}.items())).encode()

    require(digest(updated(before)) == DOWNTOWN, 'Reconcile the Downtown release first')
    target = inventory(files[SUMS])
    require(all(target[k] == before[k] for k in CITY_FILES), 'Conflicting runtime overlay')
    files.update(city)
    files[SUMS] = updated(target)


def package(base, prior, files, out):
    """Recover the exact J11 start tables. Only the verified installation supplies bytes."""
    require(digest(prior.read_bytes()) == PRIOR, 'Expected private J11 cumulative update')
    with ZipFile(prior) as z:
        script = z.read('M01-J11/Update.ps1').decode()
        previous = json.loads(script.split("@'")[1].split("'@")[0])
    source = (base/SUMS).read_bytes()
    require(digest(source) == BASE == previous['target'], 'Wrong installed edition')
    target = inventory(files[SUMS])
    hashes = {**target, SUMS: digest(files[SUMS])}
    # Reconstruct the second starting branch with the same reversible tables.
    city = dict(inventory(source))
    changes = []
    for path in CITY_FILES:
        require(target[path] == digest(files[path]), 'Missing Downtown correction')
        changes.append(dict(path=path, before=target[path], after=city[path]))
        city[path] = target[path]
    sums = ''.join(f'{h}  {k}\n' for k, h in sorted(city.items())).encode()
    require(digest(sums) == DOWNTOWN, 'Unexpected Downtown inventory')
    changes.append(dict(path=SUMS, before=DOWNTOWN, after=BASE))
    previous['states'].append(dict(name='M01 Downtown P10D', inventory=DOWNTOWN, changes=changes))
    states, payload = [], {}
    for state in previous['states']:
        before = inventory(source)
        before[SUMS] = BASE
        for item in state['changes']:
            path = item['path']
            require(before[path] == item['after'], 'Invalid predecessor')
            before[path] = item['before']
        require(before[SUMS] == state['inventory'], 'Missing starting inventory')
        for path, pin in previous['verifiers'].items():
            require(before[path] == target[path] == pin, 'Verifier changed')
        changes = []
        for path in sorted(target) + [SUMS]:
            if before.get(path) == hashes[path]:
                continue
            if path not in payload:
                data = files[path] if path in files else (base/path).read_bytes()
                require(digest(data) == hashes[path], path)
                payload[path] = data
            changes.append(dict(path=path, before=before.get(path), after=hashes[path]))
        states.append(dict(name=state['name'], inventory=state['inventory'], changes=changes))
    states.append(dict(name=TITLE, inventory=hashes[SUMS], changes=[]))
    plan = dict(states=states, target=hashes[SUMS], verifiers=previous['verifiers'],
                payload={p: hashes[p] for p in payload})
    template = Path(__file__).with_name('Update.ps1').read_text()
    script = dos(template.replace('VC01-P02B Complete', TITLE)
                 .replace('@@PLAN@@', json.dumps(plan, indent=2)))
    archive = {'Payload/'+p: data for p, data in payload.items()}
    archive['Update.ps1'] = script
    for action in ('Install', 'Rollback'):
        archive[action+'.cmd'] = launcher(action, digest(script))
    archive['Instructions.txt'] = dos(
        'M01-SK01 | Private SFX edition with Downtown, Passenger and the new Super Mutant.\n'
        'See Version.txt for supported installations. Close the game and stop the server.\n'
        'Extract the entire M01-SK01 folder beside M01.cmd. Run Install.cmd and confirm '
        'the detected version. Keep the folder with its Backup. Start M01.cmd and refresh '
        'the browser on the same host and port. No earlier update is needed.\n'
        'To undo, close the game and stop the server. Run Rollback.cmd in that folder '
        'and use a save from the restored version.\n')
    archive['Version.txt'] = dos(''.join(s['name']+' '+s['inventory']+'\n' for s in states))
    archive['Checksums.txt'] = dos(''.join(f'{digest(archive[p])}  {p}\n' for p in sorted(archive)))
    with ZipFile(out/(TITLE+'.zip'), 'x', ZIP_DEFLATED, compresslevel=5) as z:
        for path, data in sorted(archive.items()):
            info = ZipInfo(TITLE+'/'+path)
            info.compress_type = ZIP_DEFLATED
            z.writestr(info, data, compresslevel=5)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ('base', 'masters', 'output'):
        cli.add_argument(name, type=Path)
    cli.add_argument('--workers', type=int, choices=range(1, 5), default=2)
    cli.add_argument('--prior', type=Path)
    args = cli.parse_args()
    out = writable(args.output).resolve()
    require(not out.exists() and not out.is_relative_to(ROOT), 'Use a fresh private path')
    files, report = overlay(args.base, args.masters, args.workers)
    downtown(args.base, files)
    for name, data in files.items():
        path = out/'overlay'/name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    (out/'packing.json').write_text(json.dumps(report, indent=2)+'\n')
    if args.prior:
        package(args.base, args.prior, files, out)


if __name__ == '__main__':
    main()
