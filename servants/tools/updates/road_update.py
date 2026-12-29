"""Build one private road actor update, including the reviewed detection release."""
import argparse
from pathlib import Path
import tempfile
import zipfile

from complete import ROOT, SUMS, digest, inventory, require
from detection_update import INPUTS, TITLE as DETECTION_TITLE, build
from encounters import emit, git
from original_update import states
from road_overlay import DETECTION, overlay

TITLE = 'A07-Road-Actors'


def target(versions, issue, pages, revision):
    delta = dict(versions[DETECTION_TITLE])
    expected = inventory(delta[SUMS])
    # Materialize only the changed modules and atlas pages. Never write into
    # any of the supplied installations, or copy already-packed actor banks.
    with tempfile.TemporaryDirectory() as scratch:
        root = Path(scratch).resolve()
        (root / SUMS).write_bytes(versions['A05-R02'][SUMS])
        overlay(issue, root, pages, revision)
        result = (root / SUMS).read_bytes()
        rows = inventory(result)
        require(expected.keys() <= rows.keys(), 'Refusing inventory deletions')
        for name, sha in rows.items():
            if expected.get(name) == sha:
                continue
            data = (root / name).read_bytes()
            require(digest(data) == sha, name)
            delta[name] = data
        delta[SUMS] = result
    return delta


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('m01', 'p02a_zip', 'p02b_zip', 'p02c_inventory', 'p02d',
                'creatures', 'exits', 'claimant', 'originals', 'issue', 'pages', 'output'):
        parser.add_argument(arg, type=lambda p: Path(p).resolve())
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--test', action='store_true', help='Exercise install, repeat and rollback')
    mode.add_argument('--check', action='store_true', help='Compare the existing payload byte for byte')
    args = parser.parse_args()
    out = args.output
    require(out.is_dir() and not out.is_relative_to(ROOT), 'Prepare a private output directory')
    old = (args.m01, args.p02a_zip, args.p02b_zip, args.p02c_inventory, args.p02d)
    recent = (args.creatures, args.exits, args.claimant, args.originals, args.issue)
    verifiers, versions = states(old, recent, INPUTS)
    versions[DETECTION_TITLE] = build(versions, args.issue, DETECTION)
    archive = out / (TITLE + '.zip')
    if args.test:
        from test_encounters import exercise
        exercise(*old, archive, out / 'install', title=TITLE, versions=versions)
        return
    rev = git('rev-parse', 'HEAD')
    delta = target(versions, args.issue, args.pages, rev)
    if args.check:
        prefix = TITLE + '/Payload/'
        with zipfile.ZipFile(archive) as package:
            entries = [f for f in package.namelist() if f.startswith(prefix)]
            require(sorted(entries) == sorted(prefix + f for f in delta), 'Unexpected payload members')
            for name, data in delta.items():
                require(package.read(prefix + name) == data, name)
        print('Verified', len(delta), 'payload files', digest(delta[SUMS]))
    else:
        require(not archive.exists(), 'Use a new output directory')
        emit(verifiers, versions, delta, rev, out, TITLE,
             'Includes C01, X01, A05, A06, A05-R02, C02 and the A07 road actor bindings.\n')


if __name__ == '__main__':
    main()
