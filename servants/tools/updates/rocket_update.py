"""Stage the launcher presenter over the approved R12.5 private installation."""
import argparse
from pathlib import Path

from complete import ROOT, SUMS, digest, inventory, require, source
from mutant_update import cumulative, writable

BASE = '36ce665e59982a6c3ea94d7bf8a5004105bbfa3b'
LOCK = 'cc0eb5b089aaf1416b52f950316d287bcf8b22aef5bc151435c6ff3026f041bd'


ARCHIVE = 'beac8a7a33dfa1bf0247ffe67ce009ee3391b17ec39c1da6c3b5cf4471299412'


def overlay(base):
    raw = (base/SUMS).read_bytes()
    require(digest(raw) == LOCK, 'Expected A08-109-R125')
    sums = inventory(raw)
    files = {}
    for stem in ('modules', 'world_scroll', 'male'):
        name = 'servants/engine/'+stem+'.js'
        data = (base/name).read_bytes()
        require(digest(data) == sums[name], name)
        paths = [name] if stem != 'male' else [
            'servants/tools/fidelity/player.js', 'servants/tools/coverage/field.js']
        for path in paths:
            old = source(BASE, path)
            require(data.count(old) == 1, 'Reconcile packed '+path)
            data = data.replace(old, (ROOT/path).read_bytes())
        files[name] = data
        sums[name] = digest(data)
    files[SUMS] = ''.join(f'{h}  {k}\n' for k, h in sorted(sums.items())).encode()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--prior', type=Path, help='Reviewed private A08-109-R125 update')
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
        cumulative(args.prior, args.base, args.start, files, out, 'FX01', 'A08-109-R125', ARCHIVE,
                   'Includes the reviewed 109 and shared launcher flight and impact effects.\n')


if __name__ == '__main__':
    main()
