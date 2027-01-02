"""Source-side checks only. Installed players and historical saves stay portable."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent
PIN = HERE / 'runtime-pin.json'
CONFIG = Path.home() / '.config/servants/m01-root'
# These contain baked data, not just public source. Bind each to its reviewed
# source counterpart so a later logic change cannot disappear in the overlay.
BAKED = ('engine/frames.js', 'engine/identity-data.js', 'engine/music.js',
         'engine/male.js', 'mapper/restored.mjs',
         'mapper/passenger.mjs', 'mapper/road_models.mjs')
CHECK = ('REVISION.txt', 'ART-ALIASES.json', 'kit/catalog.json',
         'servants/art/cursors-private/manifest.js', 'servants/art/dialogue-private.webp',
         'servants/engine/modules.js', 'servants/engine/rat.js', *('servants/' + name for name in BAKED))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def root_path():
    value = os.getenv('M01_ROOT')
    if not value and CONFIG.is_file():
        value = CONFIG.read_text().strip()
    require(value, 'Set M01_ROOT to the verified installation. See servants/RUNTIME.md')
    return Path(value).resolve()


def index_for(root, pin):
    data = (root / 'SHA256SUMS').read_bytes()
    require(digest(data) == pin['inventory'],
            'Unapproved M01 inventory. Use the current installation or a separate historical checkout.')
    return dict(line.split('  ', 1)[::-1] for line in data.decode().splitlines())


def check_file(root, index, name):
    path = root / name
    require(name in index and path.is_file() and not path.is_symlink()
            and path.resolve().is_relative_to(root) and digest(path.read_bytes()) == index[name],
            'Missing or changed M01 file: ' + name)


def bind_modules(source, installed):
    # Only bring across the two JSON values. Never replace current engine logic.
    for name in ('yk32Pack', 'vaultUnarmedBank'):
        marker = 'const ' + name + '='
        rows = [line for line in installed.splitlines() if line.startswith(marker)]
        target = marker + 'null;'
        require(len(rows) == 1 and rows[0].endswith(';') and source.count(target) == 1,
                'Reconcile private module slot: ' + name)
        value = json.loads(rows[0][len(marker):-1])
        require(isinstance(value, dict) and value, 'Missing private module data: ' + name)
        source = source.replace(target, rows[0])
    return source.encode()


def verify(root, full=False):
    pin = json.loads(PIN.read_text())
    index = index_for(root, pin)
    for name in index if full else CHECK:
        check_file(root, index, name)
    require((root / 'REVISION.txt').read_text().strip() == pin['commit'], 'M01 revision mismatch')
    for name, expected in pin['surface'].items():
        require(index.get('servants/' + name) == expected, 'Incorrect release pin for ' + name)
    for name in BAKED:
        require(digest((SOURCE / name).read_bytes()) == pin['source'][name],
                'Source changed under baked runtime. Restage and review ' + name)
    game = root / 'servants'
    clips = (game / 'mapper/restored.mjs').read_text()
    table = re.search(r'^const installed = (.+)$', clips, re.M)
    require(table and {'Idle', 'Walk', 'Punch', 'Hit'} <=
            {row['name'] for row in json.loads(table[1]).get('RoadLocal', [])},
            'Missing sheet 106 RoadLocal clips')
    fauna = (game / 'engine/rat.js').read_text().split('\nroadFauna.install(')
    require(len(fauna) == 2 and fauna[1].strip().endswith(');'), 'Missing private fauna')
    rat = (SOURCE / 'engine/rat.js').read_bytes()
    require(b'roadFauna.install(' not in rat, 'Fauna already installed')
    return pin, {
        'engine/rat.js': rat + b'\nroadFauna.install(' + fauna[1].encode(),
        'engine/modules.js': bind_modules((SOURCE / 'engine/modules.js').read_text(),
                                          (game / 'engine/modules.js').read_text())
    }


def resolve(source, game, relative):
    # Executable source paths never silently fall through into an old release.
    if (relative.parts[:1] in (('engine',), ('mapper',), ('data',))
            and relative.suffix in {'.js', '.mjs', '.html', '.css'} or
            relative.as_posix() in {'index.html', 'mapper', 'data/item-art.json'}):
        if relative.as_posix() not in BAKED:
            path = (source / relative).resolve()
            require(path.is_relative_to(source), 'Invalid runtime path')
            return path
    return game / relative


def receipt(pin, modules):
    rev = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=SOURCE, text=True).strip()
    dirty = subprocess.check_output(['git', 'status', '--porcelain', '-uno'], cwd=SOURCE)
    return dict(mode='detached F5', source=rev, trackedChanges=bool(dirty), installation=pin['commit'],
                inventory=pin['inventory'],
                files={n: (digest(modules[n]) if n in modules else
                          pin['surface'][n] if n in BAKED else digest((SOURCE / n).read_bytes()))
                       for n in pin['surface']},
                baked=list(BAKED))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--kit', action='store_true', help='Print verified kit path only')
    parser.add_argument('--full', action='store_true', help='Check every inventory entry')
    args = parser.parse_args()
    try:
        root = root_path()
        pin, modules = verify(root, args.full)
        print(root / 'kit' if args.kit else json.dumps(receipt(pin, modules), indent=2))
    except (OSError, ValueError, KeyError) as exc:
        parser.error(str(exc))
