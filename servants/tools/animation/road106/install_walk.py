"""Compile the approved 106 walk into a fresh private M01 on the donor volume."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'servants/tools'))
from stage_guard import writable

MAPPER = 'servants/mapper/'
CAST = MAPPER + 'restored.mjs'
WALK = MAPPER + 'passenger.mjs'
SHEETS = MAPPER + 'sheets.mjs'
LAYERS = MAPPER + 'actor_layers.mjs'
ENGINE = 'servants/engine/modules.js'
SUMS = 'SHA256SUMS'
# File receipts only. The approved art and the sprite timing stay private.
INPUTS = {
    'atlas.webp': 'e7ec8c2d9960a77f70ade7b8c010f2004c3a3a74a0bcdbfb8dd519217a1599d9',
    '106-walk.json': 'a20a565722d1a0c40c00261de11b057075e8882e46139666355270848afe37df',
    'support.json': 'c6ff0a9b9926f084a6fc1e169cb6f0513c64338943f4f52b216c28d1b53943bc',
    'displacement.mjs': 'e3722f44503f2388199db0502507031de4cbe0ca9fe0cc38fc2286607f72e7d1',
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def previous(path):
    return subprocess.check_output(['git', 'show', '7f3a2a3:' + path], cwd=ROOT)


def checked(path, receipt):
    data = path.read_bytes()
    if digest(data) != receipt:
        raise ValueError(f'Unexpected input {path.name}')
    return data


def put(path, data):
    with writable(path).open('xb') as stream:
        stream.write(data)


def compile_walk(donor, assets, dest):
    donor = donor.resolve()
    dest = writable(dest).resolve()
    if (dest.exists() or dest.is_relative_to(ROOT) or dest.is_relative_to(donor)
            or dest.is_relative_to(assets.resolve())):
        raise ValueError('Use a fresh private output directory')
    subprocess.run(['./WorldMapper', '--verify'], cwd=donor, check=True)
    files = {s[66:]: s[:64] for s in (donor / SUMS).read_text().splitlines()}
    for name in files:
        src = donor / name
        if not src.is_relative_to(donor) or src.resolve() != src or '..' in Path(name).parts:
            raise ValueError('Unsafe manifest path')
    for name in (ENGINE, SHEETS, LAYERS):
        if checked(donor / name, files[name]) != previous(name):
            raise ValueError(f'Reconcile newer private code in {name} before staging')
    raw = {n: checked(assets / n, pin) for n, pin in INPUTS.items()}
    old = checked(donor / CAST, files[CAST]).decode()
    packed = old.split('const installed = ', 1)[1].splitlines()[0]
    slot = '/* private restored clips */ null'
    if old != previous(CAST).decode().replace(slot, packed):
        raise ValueError('Reconcile newer cast loader before staging')
    banks = json.loads(packed)
    row, = [x for x in banks['RoadLocal'] if x['name'] == 'Walk']
    if row['sid'] != 106 or row['page'] != '106-Walk-29b055f5882addb4.webp':
        raise ValueError('Expected the approved J11 walk')
    data = json.loads(raw['106-walk.json'])
    row.clear()
    row.update(data)
    script = (ROOT / WALK).read_text()
    header = raw['displacement.mjs'].decode().replace('export const', 'const')
    module = header + script.replace('/* private NMLOSRAB motion */ null', '{fps,deltas,rotation}')
    module = module.replace('/* private 106 support */ null', raw['support.json'].decode())
    payload = {
        ENGINE: (ROOT / ENGINE).read_bytes(), SHEETS: (ROOT / SHEETS).read_bytes(),
        LAYERS: (ROOT / LAYERS).read_bytes(),
        WALK: module.encode(), 'servants/art/restored/' + data['page']: raw['atlas.webp'],
        CAST: (ROOT / CAST).read_text().replace(slot, json.dumps(banks, separators=(',', ':'))).encode(),
    }
    from field_idle import overlays
    payload.update(overlays(donor, "7f3a2a3"))
    # Unchanged files are shared read-only. No old inode is opened for writing.
    dest.mkdir(mode=0o700)
    for name in sorted(set(files) | set(payload)):
        path = writable(dest / name)
        path.parent.mkdir(parents=True, exist_ok=True)
        if name in payload:
            put(path, payload[name])
            files[name] = digest(payload[name])
            print(files[name], name)
        else:
            os.link(donor / name, path)
    put(dest / SUMS, ''.join(f'{h}  {n}\n' for n, h in sorted(files.items())).encode())
    subprocess.run(['./WorldMapper', '--verify'], cwd=dest, check=True)


if __name__ == '__main__':
    if len(sys.argv) != 4:
        raise SystemExit('install_walk.py VERIFIED_M01 APPROVED_PRIVATE NEW_PRIVATE_STAGE')
    compile_walk(*map(Path, sys.argv[1:]))
