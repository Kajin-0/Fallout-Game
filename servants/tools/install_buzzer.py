"""Attach the approved 72s R04 listening take and four Vault 26 performances."""
from pathlib import Path
import hashlib
import json
import shutil
import sys

source, game = map(Path, sys.argv[1:])
out = game / 'servants/art/courier-private'
base = 'art/courier-private/'
out.mkdir(exist_ok=True)
frame = source / 'r04/frame.webp'
hardware = out.parent / 'dialogue-private.webp'
if hardware.exists() and frame.read_bytes() != hardware.read_bytes():
    raise ValueError('Mismatched dialogue hardware')
shutil.copyfile(frame, hardware)
shutil.copyfile(source / 'r04/review/lit.png', out / 'lit.png')
clips = {
    'idle': '840db502f57ef8f1705d6fe62b3d257c9b55efb3780c626d03185c24c080ee73',
    'collect': '9bd76870fd72d48b56e5a17f9bfa3665b76e99361d82af328bf07aea5e605706',
    'name': 'eb04e09d89251340dd54fcb4d2dbe0721fdc87ef78c6ce2225fbab4450cb4a52',
    'return': '8129d612644b4f19600fe85cc878a6a66c5a438c49c6a502c617ffa872ed9114',
    'letter': 'd46e763a7ba44d2f8f308d77eb5d7a93721dff8a5c6b6f51fdadbe2338f2d3d8',
}
lines = []
for key, digest in clips.items():
    filename = key + '.mp4'
    bank = 'r04/review' if key == 'idle' else 'live/delivery'
    data = (source / bank / filename).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(filename)
    (out / filename).write_bytes(data)
    if key != 'idle':
        lines.append(dict(id=key, voice=base+filename))
pack = dict(version='r04-scripted', frame='art/dialogue-private.webp',
            lit=base+'lit.png', idle=base+'idle.mp4', idleSound=True, lines=lines)
(out / 'manifest.js').write_text('window.SERVANTS_TALKING_HEADS ||= {};\n'
    'window.SERVANTS_TALKING_HEADS["v26-buzzer"] = ' + json.dumps(pack) + ';\n')
