"""One reversible private NPC update. Verify the cumulative starting states."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import tempfile

from complete import SUMS, ROOT, digest, inventory, require, source
from encounters import git, history, emit
from sheets import SOURCES, build

TITLE = 'A06-Originals'
START = '73a470ce381f36c6833d1ecfb469eecfc99ceac3'
PRIOR = [
    ('C01-Creatures', 'bf640750c3342f5fbd1e38033e15e1058e4e192bb3cb8712a8def01ed313e53d'),
    ('X01', 'e4ba0cf32b275235e70526bb2fade935dbe4d7e1dbd8c6b0f01e8d9c0e8ed114'),
    ('A05', 'b52056db0b111619cc8e1d0712e5698b69edd3885b2511437fc1d59fd3588066')
]
# The live city actors have their own remastered weapon banks.
RESERVE = {107, 130, 141}


def states(old, recent, prior=PRIOR):
    verifiers, versions = history(*old)
    base = inventory((old[0] / SUMS).read_bytes())
    for (name, expected), path in zip(prior, recent, strict=True):
        data = (path / SUMS).read_bytes()
        require(digest(data) == expected, name)
        rows = inventory(data)
        require(base.keys() <= rows.keys(), name + ' deletions')
        files = {SUMS: data}
        for f, sha in rows.items():
            if base.get(f) == sha:
                continue
            files[f] = (path / f).read_bytes()
            require(digest(files[f]) == sha, f)
        versions[name] = files
    return verifiers, versions


def private_delta(versions, donor, rev, archive, work):
    git('merge-base', '--is-ancestor', START, rev)
    delta = dict(versions['A05'])
    rows = inventory(delta[SUMS])
    for f in git('diff', '--name-only', START, rev, '--', 'servants/engine', 'servants/mapper', 'servants/data').splitlines():
        if not f.endswith(('.js', '.mjs')) or Path(f).name.startswith(('test_', 'test-')):
            continue
        require(re.fullmatch(r'servants/(data/(dialogs|items|npcs|probate|zones)\.js|'
                             r'engine/(dog|modules|world_scroll)\.js|mapper/(runtime\.js|'
                             r'(frontier/(companies|range|amendments|bond|charter/(details|march|palming|talents|watch))|'
                             r'sheets|original_roster|residents|content|crossfire)\.mjs))', f), f)
        data = source(rev, f)
        if f in rows:
            installed, ancestor = (donor / f).read_bytes(), source(START, f)
            require(digest(installed) == rows[f], f)
            if installed != ancestor:
                a, b = work / 'old', work / 'new'
                a.write_bytes(ancestor)
                b.write_bytes(data)
                data = subprocess.check_output(['git', 'merge-file', '-p', donor / f, a, b])
        delta[f] = data
    ids = [int(k) for k, (_, skin, _) in SOURCES.items() if skin and int(k) not in RESERVE]
    out = work / 'pages'
    build(archive, out, ids)
    for sid in ids:
        name = SOURCES[str(sid)][1] + '.json'
        meta = json.loads((out / name).read_bytes())
        for page in [name] + [p for group in meta['groups'].values() for p in group['pages']]:
            require(Path(page).name == page, page)
            delta['servants/art/originals/' + page] = (out / page).read_bytes()
    # Include any file that returned to its base content since an interim release.
    for prior in versions.values():
        for f in prior.keys() - delta.keys():
            require(f in rows, f)
            delta[f] = (donor / f).read_bytes()
            require(digest(delta[f]) == rows[f], f)
    rows.update({k: digest(v) for k, v in delta.items() if k != SUMS})
    delta[SUMS] = ''.join(f'{rows[f]}  {f}\n' for f in sorted(rows)).encode()
    return delta


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ('m01', 'p02a_zip', 'p02b_zip', 'p02c_inventory', 'p02d',
                'creatures', 'exits', 'claimant', 'characters_zip', 'output_dir'):
        cli.add_argument(arg, type=lambda p: Path(p).resolve())
    cli.add_argument('--test', action='store_true', help='exercise the built archive on a disposable base copy')
    args = cli.parse_args()
    out = args.output_dir
    require(not out.is_relative_to(ROOT) and out.is_dir(), 'Prepare a private output directory')
    old = (args.m01, args.p02a_zip, args.p02b_zip, args.p02c_inventory, args.p02d)
    verifiers, versions = states(old, (args.creatures, args.exits, args.claimant))
    if args.test:
        from test_encounters import exercise
        exercise(*old, out / (TITLE + '.zip'), out / 'install', title=TITLE, versions=versions)
    else:
        rev = git('rev-parse', 'HEAD')
        with tempfile.TemporaryDirectory(dir=out) as folder:
            delta = private_delta(versions, args.claimant, rev, args.characters_zip, Path(folder))
        emit(verifiers, versions, delta, rev, out, TITLE,
             'Also accepts and includes C01-Creatures, X01, A05 and the new road companies.\n')


if __name__ == '__main__':
    main()
