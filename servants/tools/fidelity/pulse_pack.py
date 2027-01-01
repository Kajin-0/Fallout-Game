"""Build the private PID 396 layer from the installation's resolved files.

read(path) supplies bytes after any installation-specific overrides. decode
accepts one ACM and returns its complete signed 16-bit little-endian stream.
Only stage the result in the private playable engine.
"""
import base64
import io
import json
import struct

import numpy as np
from PIL import Image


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
    raw = read('art/misc/elect.frm')
    palette = np.frombuffer(read('color.pal')[:768], dtype='u1').reshape(-1, 3)
    version, fps, _, count, *header = struct.unpack('>IHHH12h7I', raw[:62])
    check((version, fps, count) == (4, 10, 6), 'Unexpected FRM layout')
    sheet = Image.new('RGBA', (54 * count, 54 * 6))
    cells = []
    for direction in range(6):
        offset = 62 + header[12 + direction]
        row = []
        for key in range(count):
            w, h, size, x, y = struct.unpack_from('>HHIhh', raw, offset)
            offset += 12
            check(w * h == size and max(w, h) < 54, 'Bad cell')
            ix = np.frombuffer(raw, dtype='u1', count=size, offset=offset).reshape(h, w)
            offset += size
            mask = ix > 0
            check((palette[ix[mask]] <= 63).all(), 'Unexpected palette')
            tile = Image.fromarray(np.dstack((palette[ix] * 4, mask.astype('u1') * 255)))
            a, b = key * 54 + 27 - w // 2, direction * 54 + 27 - h // 2
            sheet.paste(tile, (a, b))
            row.append([a, b, w, h, x, y])
        check(offset == 62 + header[13 + direction], 'Wrong FRM boundary')
        cells.append(row)
    image = io.BytesIO()
    sheet.save(image, 'PNG')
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
    return dict(art=encode(image.getvalue()), cells=cells, fps=fps, clips=clips)


def stage(engine, payload):
    token = 'const yk32Pack=null;'
    check(engine.count(token) == 1, 'Expected one unstaged pulse slot')
    return engine.replace(token, 'const yk32Pack=' + json.dumps(payload, separators=(',', ':')) + ';')
