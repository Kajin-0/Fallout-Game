"""Build the approved 109 dodge and equipment layer for a calibrated private M01."""
import argparse
import csv
import json
from pathlib import Path

from atlas109 import repack
from complete import ROOT, SUMS, digest, inventory, require
from mutant_update import ART, archive, reader, writable

LOCKS = {
    'R12': 'eab82ed88cfd368eee4060566902183fa14f3caf306f0beda471c935166dbc94',
    'R12.2': 'ca4a0beac27a27d2aaa74a36e1fc1b763b4ec790821de6aaac0b5491d9ce6a1b',
    'R12.3': '90fd9ef57f6e9d6ab89d41024da5af9145022efd109e74e27117dada1a2aca2f',
    'R12.4': 'f3662a8667c1f22c033a793c8073e01f6fbfe1edee85926d37ea53c1b0157555',
    'R12.5': '81b82a7ee88d7a5dbb5a6f5a2585d7f758f48b2638249e89cd69da64da39f605',
}
SELECTOR = 'servants/mapper/restored.mjs'
BLOCKS = (4, *range(12, 38))
DODGES = {4: 19, 16: 28, 26: 21, 34: 24}


def selections(root):
    actions, read = {}, {}
    for rev, lock in LOCKS.items():
        p = root/('A08-'+rev)/'109'
        read[rev] = reader(p, lock)
        table = (p/'Actions.csv').read_bytes()
        require(inventory((p/SUMS).read_bytes())['./Actions.csv'] == digest(table), rev)
        actions[rev] = {int(r['block']): r for r in csv.DictReader(table.decode().splitlines())}
    a, b, c, d, e = actions.values()
    for n in BLOCKS:
        chain = {}
        if n != 4:
            initial = json.loads(read['R12'](f'109-{n}.json'))['sha256']
            require(initial == b[n]['oldSHA'] and b[n]['newSHA'] == c[n]['oldSHA']
                    and c[n]['newSHA'] == d[n]['1page'], n)
            chain.update(zip(list(LOCKS)[:3], [initial, b[n]['newSHA'], c[n]['newSHA']]))
        require(e[n]['1page'] == d[n]['2page'], n)
        chain.update({'R12.4': d[n]['2page'], 'R12.5': e[n]['2page']})
        rev = next(k for k, h in chain.items() if h == e[n]['2page'])
        require((rev == 'R12.5') == (n in DODGES), n)
        meta = read[rev](f'109-{n}.json')
        row = json.loads(meta)
        data = read[rev](f'109-{n}.webp')
        require(row['sha256'] == digest(data) == chain[rev], n)
        keys, count = int(e[n]['keys']), int(e[n]['2poses'])
        require(row['name'] == e[n]['action'] and row['block'] == n, n)
        require(list(map(len, row['frames'])) == [count]*6 and count == DODGES.get(n, count), n)
        times = row.get('times', list(range(keys)))
        require(row.get('keys', keys) == keys and len(times) == count and times == sorted(set(times))
                and times[0] == 0 and times[-1] < keys and set(range(keys)) <= set(times), n)
        prior = d[n]['1page'] if n == 4 else a[n]['sha']
        yield row, data, dict(installed=prior, selected=rev, lineage=chain, metadata=digest(meta), keys=keys)


def bank(base, sums):
    packed = (base/SELECTOR).read_bytes()
    require(sums[SELECTOR] == digest(packed), SELECTOR)
    prefix = b'const installed = '
    line, = (s for s in packed.splitlines() if s.startswith(prefix))
    source = (ROOT/SELECTOR).read_bytes()
    placeholder, = (s for s in source.splitlines() if s.startswith(prefix))
    require(source.replace(placeholder, line) == packed, 'Reconcile installed selector')
    banks = json.loads(line[len(prefix):])
    rows = {r['block']: r for r in banks['SuperMutant']}
    require(len(banks['SuperMutant']) == len(rows) == 39, 'Incomplete 109 bank')

    def render():
        return packed.replace(line, prefix+json.dumps(banks, separators=(',', ':')).encode())
    return rows, render


def overlay(base, root):
    sums = inventory((base/SUMS).read_bytes())
    rows, render = bank(base, sums)
    files, report = {}, []
    for row, data, receipt in selections(root):
        n = row['block']
        old = rows[n]
        require(all(old[k] == row[k] for k in ('sid', 'block', 'group', 'name', 'page', 'contact')), n)
        require(old.get('keys', len(old['frames'][0])) == receipt['keys'], n)
        path = ART+old['page']
        before = (base/path).read_bytes()
        require(digest(before) == sums[path] == receipt.pop('installed'), path)
        packed, payload, stats = repack(row, data)
        files[path] = payload
        receipt.update(stats, block=n, group=row['group'], name=row['name'], contact=row['contact'],
                       prior=[old['width'], old['height'], len(before), sums[path]],
                       source=[row['width'], row['height'], len(data), digest(data)],
                       result=[packed['width'], packed['height'], len(payload), digest(payload)])
        report.append(receipt)
        for k in ('times', 'keys'):
            old.pop(k, None)
        old.update({k: packed[k] for k in ('frames', 'width', 'height', 'times', 'keys') if k in packed})
        print(n, receipt['selected'], row['name'], stats['samples'], len(data), len(payload), flush=True)
    files[SELECTOR] = render()
    sums.update({k: digest(v) for k, v in files.items()})
    files[SUMS] = ''.join(f'{s}  {k}\n' for k, s in sorted(sums.items())).encode()
    return files, report, rows


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ('base', 'reviews', 'output'):
        p.add_argument(arg, type=Path)
    p.add_argument('--prior', type=Path, help='Reviewed A08-109.zip for the cumulative update')
    p.add_argument('--start', action='append', default=[], type=Path, help='Additional verified M01')
    a = p.parse_args()
    out = writable(a.output).resolve()
    require(not out.is_relative_to(ROOT) and not out.exists(), 'Choose fresh private output')
    files, report, rows = overlay(a.base, a.reviews)
    out.mkdir(parents=True)
    for name, data in files.items():
        path = out/'overlay'/name
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open('xb') as f:
            f.write(data)
    (out/'actions.json').write_text(json.dumps(report, indent=2)+'\n')
    checks = [rows[b] for b in BLOCKS]
    (out/'registrations.json').write_text(json.dumps(checks)+'\n')
    print(len(files), digest(files[SUMS]))
    if a.prior:
        archive(a.prior, a.base, a.start, files, out, equipment=True)


if __name__ == '__main__':
    main()
