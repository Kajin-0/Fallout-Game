"""Pack the procedural PID 396 atlas alongside the resolved private sounds.

read(path) supplies bytes after any installation-specific overrides. decode
accepts one ACM and returns its complete signed 16-bit little-endian stream.
Only stage the result in the private playable engine.
"""
import base64
import tempfile
from pathlib import Path
import json
import struct

from bake_pulse import bake, compile_volume


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def encode(data):
    return base64.b64encode(data).decode('ascii')


def pack(read, decode):
    item = read('proto/items/00000396.pro')
    check(struct.unpack_from('>i', item, 81)[0] == 0x500000D and item[121:] == b'#',
          'Unexpected projectile or sound family for PID 396')
    table = read('proto/misc/misc.lst').splitlines()
    proto = read('proto/misc/' + table[12].decode('ascii').strip().lower())
    check(struct.unpack_from('>i', proto, 8)[0] == 0x500000E, 'Projectile FID changed')
    listing = read('art/misc/misc.lst').splitlines()
    check(listing[14].strip().lower() == b'elect.frm', 'Unexpected projectile art')
    # Check the original identity, but never decode the sprite into this build.
    with tempfile.TemporaryDirectory() as tmp:
        bake(compile_volume(tmp),Path(tmp))
        volume = encode((Path(tmp)/'volume.png').read_bytes())
        meta = json.loads((Path(tmp)/'volume.json').read_text())
    clips = {}
    names = dict(Fire='wa#1xxx1', Flesh='wh#1fxx1', Metal='wh#1mxx1',
                 Stone='wh#1sxx1', Wood='wh#1wxx1', Load='wr#1xxx1', Dry='wo#1xxx1')
    for cue, file in names.items():
        acm = read('sound/sfx/' + file + '.acm')
        n, channels, rate = struct.unpack_from('<IHH', acm, 4)
        pcm = decode(acm)
        # The ACM header says 2 even on odd sample counts. CE plays SFX
        # through its mono buffer without splitting or dropping samples.
        check(channels in (1, 2) and len(pcm) == 2 * n and rate > 0, 'Bad PCM for ' + cue)
        clips['yk32' + cue] = [rate, encode(pcm)]
    return dict(volume=volume, views=meta['cells'], scale=meta['scale'], clips=clips)


def stage(engine, payload):
    token = 'const yk32Pack=null;'
    check(engine.count(token) == 1, 'Expected one unstaged pulse slot')
    return engine.replace(token, 'const yk32Pack=' + json.dumps(payload, separators=(',', ':')) + ';')
