"""Run the extracted installer in temporary private copies. Keep one M01 for browser tests."""
import argparse
import os
from pathlib import Path
import shutil
import tempfile
import test_complete as tc
from complete import ROOT, SUMS, digest, inventory, require
from encounters import TITLE, history


def exercise(base, first, second, receipt, survey, package, scratch, *, title=TITLE, versions=None):
    tc.TITLE = title
    require(not scratch.is_relative_to(ROOT), 'Use a new private output directory')
    scratch.mkdir()
    if versions is None:
        _, versions = history(base, first, second, receipt, survey)
    require(all(not f.is_symlink() for f in base.rglob('*')), 'Linked release source')

    def install(folder, initial, retain=False):
        # Hard link the immutable files only. Every possible write target,
        # including every negative test file, gets an independent inode.
        tc.extract(package, folder)
        payload = folder / title / 'Payload'
        paths = {p.relative_to(payload).as_posix() for p in payload.rglob('*') if p.is_file()}
        target = inventory((payload / SUMS).read_bytes())
        target[SUMS] = digest((payload / SUMS).read_bytes())
        def copy(src, dest):
            if Path(src).relative_to(base).as_posix() in paths:
                return shutil.copy2(src, dest)
            return os.link(src, dest)
        shutil.copytree(base, folder, copy_function=copy, dirs_exist_ok=True)
        for rel, data in initial.items():
            require(rel in paths, rel)
            (folder / rel).parent.mkdir(parents=True, exist_ok=True)
            with (folder / rel).open('wb') as out:
                out.write(data)
        before = tc.snapshot(folder, paths)
        if retain:
            tc.run(folder, message='Cancelled', answer='N')
            for path, msg in [(folder / SUMS, 'Unsupported or modified'),
                              (payload / 'servants/mapper/crossfire.mjs', 'File changed')]:
                data = path.read_bytes()
                path.write_bytes(data + b'x')
                tc.run(folder, message=msg, success=False)
                require(path.read_bytes() == data + b'x', 'Overwrote changed file')
                path.write_bytes(data)
            extra = folder / 'servants/mapper/crossfire.mjs'
            with extra.open('xb') as f:
                f.write(b'local')
            tc.run(folder, message='Unrecognized file', success=False)
            require(extra.read_bytes() == b'local', 'Addition overwritten')
            extra.unlink()
            require(not (folder / title / 'Backup').exists(), 'Preflight wrote a backup')
            before = tc.snapshot(folder, paths)
        tc.run(folder, message='Install verified')
        final = tc.snapshot(folder, paths)
        require(all(s and s[0] == target[k] for k, s in final.items()), 'Incomplete update')
        tc.check_manifest(folder / title / 'Backup', before, final)
        tc.run(folder, message='Already current')
        require(tc.snapshot(folder, paths) == final, 'Repeat wrote a file')
        tc.run(folder, 'Rollback', message='Rollback verified')
        restored = tc.snapshot(folder, paths)
        require(all((not v and not restored[k]) or
                    (v and restored[k] and restored[k][0] == v[0])
                    for k, v in before.items()), 'Incomplete rollback')
        if retain:
            tc.run(folder, message='Install verified')
            print('PLAYABLE', folder, target[SUMS])
        print('PASS', name, flush=True)

    for name, files in versions.items():
        if name == 'Corrected M01':
            install(scratch / 'M01', files, True)
        else:
            with tempfile.TemporaryDirectory(dir=scratch, prefix=name + ' ') as d:
                install(Path(d), files)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ('m01', 'p02a_zip', 'p02b_zip', 'p02c_inventory', 'p02d', 'package', 'scratch'):
        cli.add_argument(arg, type=lambda p: Path(p).resolve())
    exercise(*vars(cli.parse_args()).values())
