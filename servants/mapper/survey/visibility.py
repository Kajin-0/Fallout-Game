"""Build private foreground rules without changing any map, save or image.
For an existing import: python visibility.py MASTER.DAT kit/survey new-index.json
"""
import argparse
import base64
import json
import struct
from pathlib import Path

from archive import Archive, KINDS, Reader
from frames import image_at


def rule(extended, flags):
    # Ordinary, front, either, both. The end bit restricts the first two.
    if flags & 0xfc000:
        return -1
    face = (1 if extended & 0x88000000 else 2 if extended & 0x10000000
            else 3 if extended & 0x20000000 else 0)
    return face | (4 if flags & 0x10000000 else 0)


def foreground(dat, pieces, sites):
    (w, h), (x, y), ink, _, _ = image_at(dat.read('art/intrface/egg.frm'))
    defaults, exceptions, types = {}, {}, {}
    for p in pieces:
        pid = next((int(t[4:]) for t in p['tags'] if t.startswith('pid-')
                    and int(t[4:]) >> 24 in (2, 3)), None)
        if pid is None or p.get('flat'):
            continue
        if pid not in types:
            proto = dat.proto(pid)
            raw = dat.read('proto/' + KINDS[pid >> 24] + '/' + proto['file'])
            ext = struct.unpack_from('>I', raw, 24)[0]
            types[pid] = ext, rule(ext, proto['flags'])
        defaults[p['id']] = types[pid][1]
    # A placed object can override its prototype. Index just those differences
    # by the converter's stable source record ID, never by screen coordinates.
    sources = {s['id'] for s in sites}
    for key in dat.maps():
        name = Path(key).stem
        if 'survey-' + name not in sources:
            continue
        changes = {}
        for floor in Reader(dat, key).decode()['floors'].values():
            for obj in floor['objects']:
                if obj['pid'] in types:
                    ext, base = types[obj['pid']]
                    value = rule(ext, obj['flags'])
                    if value != base:
                        changes['survey-' + str(obj['at'])] = value
        if changes:
            exceptions[name] = changes
    return dict(w=w, h=h, x=x, y=y, mask=base64.b64encode(ink).decode('ascii'),
                defaults=defaults, exceptions=exceptions)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('archive', 'survey', 'output'):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    index = json.loads((args.survey / 'index.json').read_bytes())
    parts = json.loads((args.survey / 'pieces.json').read_bytes())
    index['foreground'] = foreground(Archive(args.archive), parts, index['sites'])
    args.output.write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
