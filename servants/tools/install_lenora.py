"""Attach the private R05 media to a staged game before generating SHA256SUMS."""
import argparse
import hashlib
import json
import shutil
import subprocess
from pathlib import Path

ROUTES = {
    'case': ('voss', 'start'), 'insure': ('voss', 'start'),
    'fitch': ('voss', 'fitch'), 'wire': ('overseer-wire', 'start'),
    'chair': ('spans-slot', 'both'),
}


def install(source, game):
    art = game / 'servants/art'
    dest = art / 'lenora-private'
    hashes = {}
    for row in (source / 'SHA256SUMS').read_text().splitlines():
        digest, name = row.split(maxsplit=1)
        hashes[name.removeprefix('./')] = digest

    def verified(name):
        path = source / name
        if hashlib.sha256(path.read_bytes()).hexdigest() != hashes[name]:
            raise ValueError(f'Invalid R05 asset {name}')
        return path

    rows = json.loads(verified('evidence/script/lines.json').read_text())
    if len(rows) != len(ROUTES) or {r['key'] for r in rows} != ROUTES.keys():
        raise ValueError('Incomplete dialogue pack')
    base = 'art/lenora-private/'
    lines = []
    copies = {}
    for row in rows:
        key = row['key']
        obj, node = ROUTES[key]
        if (row['object'], row['node']) != (obj, node):
            raise ValueError(f'Unexpected speaker route {key}')
        file = key + '.mp4'
        copies[file] = verified('clips/' + file)
        lines.append(dict(id=key, object=obj, node=node, text=row['quote'], voice=base + file))
    copies['idle.mp4'] = verified('idle.mp4')
    frame = verified('hardware.webp')
    target = art / 'dialogue-private.webp'
    if target.exists() and target.read_bytes() != frame.read_bytes():
        raise ValueError('Conflicting dialogue hardware')
    dest.mkdir(exist_ok=True)
    for file, path in copies.items():
        shutil.copyfile(path, dest / file)
    shutil.copyfile(frame, target)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(copies['idle.mp4']),
                    '-frames:v', '1', str(dest / 'lit.png')], check=True)
    media = dict(version='r05', frame='art/dialogue-private.webp',
                 lit=base+'lit.png', idle=base+'idle.mp4', lines=lines)
    (dest / 'manifest.js').write_text('window.SERVANTS_TALKING_HEADS ||= {};\n'
        'window.SERVANTS_TALKING_HEADS.lenora = ' + json.dumps(media) + ';\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('game', type=Path)
    args = parser.parse_args()
    install(args.source, args.game)
