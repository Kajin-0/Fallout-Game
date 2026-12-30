"""Overlay FX02 on verified private FX01 engines without replacing district data."""
import argparse
from pathlib import Path

from complete import ROOT, SUMS, digest, inventory, require, source
from mutant_update import cumulative, writable

BASE = 'b91eaa8f4bbb3b84d3c6b8eccc10da84972eda09'
LOCK = '34cf9255de2da7224426f49c6587015f9b3db83da1f7eed5587bfa8c3ff24593'
ARCHIVE = '56f6eef19e486eb6daa0ed0d57d42ca3a280913d573542c0e8e3407ec98bac3e'


def overlay(base):
    raw = (base/SUMS).read_bytes()
    require(digest(raw) == LOCK, 'Expected the verified FX01 combined installation')
    sums = inventory(raw)
    files = {}
    for item in ('engine/modules.js', 'engine/male.js', 'engine/core.js', 'data/items.js'):
        name = 'servants/'+item
        data = (base/name).read_bytes()
        require(digest(data) == sums[name], name)
        paths = [name]
        if item == 'engine/male.js':
            paths.extend(['servants/tools/fidelity/player.js', 'servants/tools/coverage/field.js'])
        for path in paths:
            old = source(BASE, path)
            new = (ROOT/path).read_bytes()
            if item == 'engine/core.js':
                # Other regions contain generated, private registrations.
                start, end = b'function spawnFloat16(', b'function applyPoison16('
                old = old[old.index(start):old.index(end)]
                new = new[new.index(start):new.index(end)]
            require(data.count(old) == 1, 'Reconcile packed '+path)
            data = data.replace(old, new)
        files[name] = data
        sums[name] = digest(data)
    files[SUMS] = ''.join(f'{h}  {k}\n' for k, h in sorted(sums.items())).encode()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--prior', type=Path, help='Verified FX01 cumulative update')
    parser.add_argument('--start', type=Path, action='append', default=[])
    args = parser.parse_args()
    out = writable(args.output).resolve()
    require(not out.exists() and not out.is_relative_to(ROOT), 'Use a fresh private output')
    files = overlay(args.base)
    for name, data in files.items():
        path = out/'overlay'/name
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(data)
    print(digest(files[SUMS]))
    if args.prior:
        cumulative(args.prior, args.base, args.start, files, out, 'FX02', 'FX01', ARCHIVE,
                   'Includes rocket impact timing, blast spread and explosive reactions.\n')


if __name__ == '__main__':
    main()
