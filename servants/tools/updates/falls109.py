"""Stage approved private 109 falls on the camera-calibrated M01 release."""
import argparse
import json
from pathlib import Path

from atlas109 import repack
from complete import ROOT, SUMS, digest, inventory, require, source
from mutant_update import ART, cumulative, writable

BASE = 'faaa88e1fa12736faf60070dc64b7bdc1194b0ef'
LOCK = '61c340fbccfcb24182ab3c4e4cc19fa6eb200ef9299283189a5feb96e69776d5'
FX03 = '9920cb6695b9eaab7c99b59ffe618239ee263bf7730cae4bdfa14bdd374d9d68'
TITLE = 'A08-109-R134'
PAGES = {
    'front': '60aa04313e8a81af4da2f78d34a5cfeb3cdd01f30bc81fb5139584fc6fecb2fe',
    'back': '6b486e28a4754b221668e33228701897ac0a4522efe0851c224fdc0dbcdd7f93',
    'CH': 'ff60a27fe6fa08f8725bbe749058b7329372e391c20232227aa782c17bb3748c',
    'CJ': '8447861e23681243b5c4899b8be8bc81cff4a00ca5e446fb64e4d94a9710027f',
}
SHEETS = 'servants/mapper/sheets.mjs'
CAST = 'servants/mapper/restored.mjs'
SLOT = '/* private restored clips */ null'


def overlay(base, pages):
    raw = (base / SUMS).read_bytes()
    require(digest(raw) == LOCK, 'Expected checked VC03-P06R3 inventory')
    sums = inventory(raw)
    for path in (CAST, SHEETS):
        require(digest((base / path).read_bytes()) == sums[path], path)
    require(source(BASE, SHEETS) == (base / SHEETS).read_bytes(), SHEETS)
    prior = (base / CAST).read_text()
    data = prior.split('const installed = ', 1)[1].splitlines()[0]
    require(source(BASE, CAST).decode().replace(SLOT, data) == prior, CAST)
    banks = json.loads(data)
    files = {SHEETS: (ROOT / SHEETS).read_bytes()}
    report = {}
    for stem, lock in PAGES.items():
        path = pages / f'109-R134-{stem}.json'
        record = path.read_bytes()
        require(digest(record) == lock, 'Wrong registration '+stem)
        row = json.loads(record)
        payload = path.with_suffix('.webp').read_bytes()
        require(digest(payload) == row['sha256'], 'Wrong image '+stem)
        packed, blob, stats = repack(row, payload)
        require(len(blob) <= len(payload) and
                packed['width']*packed['height'] <= row['width']*row['height'],
                'Packing regression '+stem)
        name = f"109-{row['name']}-{packed['sha256'][:16]}.webp"
        packed['page'] = name
        require(ART+name not in sums and
                all(r['name'] != row['name'] for r in banks['SuperMutant']), name)
        files[ART+name] = blob
        banks['SuperMutant'].append(packed)
        report[stem] = dict(stats, page=name, before=[row['width'], row['height'], len(payload)],
                            after=[packed['width'], packed['height'], len(blob)])
    text = (ROOT / CAST).read_text()
    require(text.count(SLOT) == 1, CAST)
    files[CAST] = text.replace(SLOT, json.dumps(banks, separators=(',', ':'))).encode()
    sums.update({k: digest(v) for k, v in files.items()})
    files[SUMS] = ''.join(f'{h}  {k}\n' for k, h in sorted(sums.items())).encode()
    return files, report


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    for key in ('base', 'pages', 'output'):
        cli.add_argument(key, type=Path)
    cli.add_argument('--prior', type=Path, help='Verified cumulative FX03 archive')
    cli.add_argument('--start', type=Path, action='append', default=[])
    args = cli.parse_args()
    out = writable(args.output).resolve()
    require(not out.exists() and not out.is_relative_to(ROOT), 'Use a fresh private path')
    files, report = overlay(args.base, args.pages)
    for name, data in files.items():
        p = out / 'overlay' / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
    (out / 'packing.json').write_text(json.dumps(report, indent=2)+'\n')
    print(digest(files[SUMS]))
    if args.prior:
        cumulative(args.prior, args.base, args.start, files, out, TITLE, 'FX03', FX03,
                   'Includes FX03, current district updates and both Super Mutant falls.\n')


if __name__ == '__main__':
    main()
