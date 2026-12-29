"""Apply claimant source changes to a separate private C01 installation copy."""
from contact_rows import table
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zlib

ROOT = Path(__file__).resolve().parents[3]
BASE = '2d4f248d4f758638232d5f5f8c9209866c009829'
CAST = 'servants/tools/aftermath/cast.js'
PACK = 'servants/engine/male.js'
APP = ('servants/engine/core.js', 'servants/engine/modules.js',
       'servants/mapper/frontier/bridge.mjs', 'servants/mapper/frontier/charter/admissions.mjs', PACK)


# The merged campaign and the handoff code in core/bridge must agree on
# the exit API. All paths are relative to the private C01 installation.
NEW_GRID = 'servants/mapper/borders.mjs'
EXITS = (
    'servants/data/dialogs.js', 'servants/engine/world_scroll.js', NEW_GRID,
    'servants/mapper/frontier/districts/municipal.mjs',
    'servants/mapper/frontier/main.mjs', 'servants/mapper/frontier/stops.mjs',
    'servants/mapper/zone.mjs', 'servants/mapper/session.mjs',
    'servants/mapper/runtime.js', 'servants/mapper/survey/camera.mjs',
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def original(path):
    return subprocess.check_output(['git', '-C', ROOT, 'show', BASE + ':' + path])


def store(path, data):
    if path.is_file() and path.read_bytes() == data:
        return
    path.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(data)
    os.chmod(tmp.name, 0o644)
    os.replace(tmp.name, path)


def overlay(source, stage, prior, current, fits):
    if 'issueOutfits' in (ROOT/CAST).read_text():
        raise ValueError('Historical A05 overlays require the A05 source. Apply issue_overlay to that base.')
    if source.resolve() == stage.resolve():
        raise ValueError('Use a separate disposable installation')
    def read(root):
        return {s[66:]: s[:64] for s in (root / 'SHA256SUMS').read_text().splitlines()}

    inv, installed = read(source), read(stage)
    edits = {}

    def check(path, new=False):
        target = stage / path
        if target.is_symlink() or not target.resolve().is_relative_to(stage.resolve()):
            raise ValueError(path)
        if new and path not in installed and not target.exists():
            return
        if not target.is_file() or digest(target.read_bytes()) != installed.get(path):
            raise ValueError('Unexpected installed file: ' + path)

    for path in (*APP, *EXITS):
        check(path, path == NEW_GRID)
        if path == NEW_GRID:
            edits[path] = (ROOT / path).read_bytes()
            installed[path] = digest(edits[path])
            continue
        before = source / path
        code = before.read_bytes()
        if digest(code) != inv[path]:
            raise ValueError('Unexpected source file: ' + path)
        base = original(path)
        public = (ROOT / path).read_bytes()
        if public != base:
            if code == base:
                code = public
            else:
                with tempfile.NamedTemporaryFile() as tmp:
                    tmp.write(base)
                    tmp.flush()
                    code = subprocess.check_output(['git', 'merge-file', '-p', before, tmp.name, ROOT / path])
        if path == PACK:
            anchor = original(CAST).strip()
            if code.count(anchor) != 1:
                raise ValueError('Expected a single matching packed A04 cast')
            actor = (ROOT / CAST).read_bytes().strip()
            token = b'/* claimant contacts */{}'
            if actor.count(token) != 1:
                raise ValueError('Missing contact registration')
            actor = actor.replace(token, table(current, prior))
            panels = (fits / 'layers.json').read_bytes()
            for groups in json.loads(panels).values():
                for info in groups.values():
                    name = Path(info['src']).name
                    if info['src'] != 'art/takes/Claimant/' + name:
                        raise ValueError(name)
                    rel = 'servants/' + info['src']
                    data = (fits / name).read_bytes()
                    check(rel, new=True)
                    if digest(data) != info['sha256']:
                        raise ValueError(name)
                    edits[rel] = data
                    installed[rel] = digest(data)
            code = code.replace(anchor, actor.replace(b'/* claimant fittings */{}', panels))
        installed[path] = digest(code)
        edits[path] = code
    edits['SHA256SUMS'] = ''.join(f'{h}  {path}\n' for path, h in sorted(installed.items())).encode()
    for path, data in edits.items():
        store(stage / path, data)
        print(digest(data), len(data), len(zlib.compress(data, 9)), path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('stage', type=Path)
    parser.add_argument('prior', type=Path, help='A03 native records')
    parser.add_argument('current', type=Path, help='A04 native records')
    parser.add_argument('fits', type=Path, help='Private panel output')
    args = parser.parse_args()
    overlay(args.source, args.stage, args.prior, args.current, args.fits)
