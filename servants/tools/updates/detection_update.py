"""Build or exercise the cumulative private detection update using approved overlays."""
import argparse
from pathlib import Path
import subprocess
import tempfile

from complete import SUMS, ROOT, digest, inventory, require, source
from encounters import git, emit
from original_update import states, PRIOR

TITLE = 'C02-Detection'
BASE = '37996c56f8a413aac35bdf2672133ad84913fd30'
INPUTS = PRIOR + [
    ('A06-Originals', 'b0cd3f74295b675468c806df14fe039c3eb246c2837afa19acd24df826967f4a'),
    ('A05-R02', '6c2ebe925c3b7dedf0bfe6b453714d868110db0af336b2fb1a49e8f3470508ac')
]
MODULES = {'servants/mapper/frontier/' + name + '.mjs' for name in
           ('atlas', 'bridge', 'deck', 'detection', 'explore', 'main', 'range', 'stops', 'traffic')}


def modules(donor, rows, rev):
    """Keep the actual private road network even when public geography differs."""
    git('merge-base', '--is-ancestor', BASE, rev)
    paths = git('diff', '--name-only', BASE, rev, '--', 'servants/engine',
                'servants/mapper', 'servants/data').splitlines()
    changed = {f for f in paths if f.endswith(('.js', '.mjs')) and
               not Path(f).name.startswith(('test_', 'test-'))}
    require(changed == MODULES, 'Review runtime changes: ' + str(changed ^ MODULES))
    with tempfile.TemporaryDirectory() as temp:
        for f in sorted(changed):
            data = source(rev, f)
            if f in rows:
                original, installed = source(BASE, f), (donor / f).read_bytes()
                require(digest(installed) == rows[f], f)
                if original != installed:
                    before, after = Path(temp) / 'public', Path(temp) / 'edited'
                    before.write_bytes(original)
                    after.write_bytes(data)
                    data = subprocess.check_output(['git', 'merge-file', '-p', donor / f, before, after])
            else:
                require(f.endswith('/detection.mjs') and not (donor / f).exists(), f)
            yield f, data


def build(versions, donor, rev):
    delta = dict(versions['A05-R02'])
    rows = inventory(delta[SUMS])
    delta.update(modules(donor, rows, rev))
    for prior in versions.values():
        for f in prior.keys() - delta.keys():
            data = (donor / f).read_bytes()
            require(digest(data) == rows[f], f)
            delta[f] = data
    rows.update({f: digest(data) for f, data in delta.items() if f != SUMS})
    delta[SUMS] = ''.join(f'{rows[f]}  {f}\n' for f in sorted(rows)).encode()
    return delta


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('m01', 'p02a_zip', 'p02b_zip', 'p02c_inventory', 'p02d',
                'creatures', 'exits', 'claimant', 'originals', 'issue', 'output'):
        parser.add_argument(arg, type=lambda p: Path(p).resolve())
    parser.add_argument('--test', action='store_true')
    args = parser.parse_args()
    out = args.output
    require(not out.is_relative_to(ROOT) and out.is_dir(), 'Prepare a private output directory')
    old = (args.m01, args.p02a_zip, args.p02b_zip, args.p02c_inventory, args.p02d)
    recent = (args.creatures, args.exits, args.claimant, args.originals, args.issue)
    verifiers, versions = states(old, recent, INPUTS)
    if args.test:
        from test_encounters import exercise
        exercise(*old, out / (TITLE + '.zip'), out / 'install', title=TITLE, versions=versions)
    else:
        rev = git('rev-parse', 'HEAD')
        emit(verifiers, versions, build(versions, args.issue, rev), rev, out, TITLE,
             'Also accepts and includes C01-Creatures, X01, A05, A06-Originals and A05-R02.\n')


if __name__ == '__main__':
    main()
