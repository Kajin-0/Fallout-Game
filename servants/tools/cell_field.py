"""Prepare one private VCTYDWTN cycle before the M01 manifest is sealed.

Call build(master_dat, survey_pieces_bytes) and install the returned kit-relative
files atomically. No source pixels or archive paths belong in the repository.
"""
from hashlib import sha256
from io import BytesIO
import json
import struct
import zlib
from PIL import Image


def source(stream):
    stream.seek(-8, 2)
    size, length = struct.unpack('<II', stream.read(8))
    stream.seek(length - size - 8)
    expected = {
        'art/scenery/forcfd02.frm': '5620d139f805cff4068c9904fac74df0521d87dcc85d13bb92ef591483f3273b',
        'color.pal': '315e06106c42646067117bc84cfdb11c992a5a3a5e058fcaaf24d5c0531a5df9'
    }
    found = {}
    for _ in range(int.from_bytes(stream.read(4), 'little')):
        name = stream.read(int.from_bytes(stream.read(4), 'little')).decode('latin1').lower().replace('\\', '/')
        compressed, raw, count, pos = struct.unpack('<BIII', stream.read(13))
        if name in expected:
            back = stream.tell()
            stream.seek(pos)
            data = stream.read(count)
            stream.seek(back)
            if compressed:
                data = zlib.decompress(data)
            if len(data) != raw or sha256(data).hexdigest() != expected[name]:
                raise ValueError('Unrecognized original ' + name)
            found[name] = data
    return found['art/scenery/forcfd02.frm'], found['color.pal']


def build(master_dat, pieces):
    with open(master_dat, 'rb') as stream:
        frm, palette = source(stream)
    _, fps, _, count = struct.unpack_from('>IHHH', frm)
    # The short diagonal field spans the centre of the original long
    # emitter. Clip to the historical blocking mask without stretching.
    records = [p for p in json.loads(pieces) if p['id'] != 'cell-light']
    gate = next(p for p in records if p['id'] == 'sv-s1594-1581')
    w, h = gate['pixels']
    strip = Image.new('RGBA', (w * count, h))
    pos = 62
    for i in range(count):
        width, height, size, dx, dy = struct.unpack_from('>HHIhh', frm, pos)
        pos += 12
        frame = Image.frombytes('P', (width, height), frm[pos:pos+size])
        pos += size
        frame.putpalette(bytes(min(255, c * 4) for c in palette[:768]))
        frame.info['transparency'] = 0
        left, top = (width - w)//2 - dx, (height - h)//2 - dy
        strip.paste(frame.convert('RGBA').crop((left, top, left+w, top+h)), (i*w, 0))
    files = {}
    def export(im):
        buf = BytesIO()
        im.save(buf, 'PNG')
        path = 'survey/cycles/' + sha256(buf.getvalue()).hexdigest()[:24] + '.png'
        files[path] = buf.getvalue()
        return path
    light = {**gate, 'id': 'cell-light', 'label': 'Cell B emitter', 'art': export(strip.crop((0, 0, w, h))),
             'projectArt': 'art/scenery/forcfd02.frm', 'loop': dict(art=export(strip), count=count, rate=fps, overlay=False)}
    light.pop('sheet', None)
    light['thumb'] = light['art']
    light['tags'] = ['survey', 'scenery', 'forcfd02', 'turn-0', 'cell-span']
    records.append(light)
    files['survey/pieces.json'] = json.dumps(records, separators=(',', ':')).encode()
    return files
