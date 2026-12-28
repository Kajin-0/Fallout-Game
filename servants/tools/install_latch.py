"""Attach the approved R08 loop and four scripted Broken Hills performances."""
from pathlib import Path
import hashlib
import json
import shutil
import sys

source, game = map(Path, sys.argv[1:])
out = game / 'servants/art/scout-private'
base = 'art/scout-private/'
out.mkdir(exist_ok=True)
frame = source / 'r08/frame.webp'
hardware = out.parent / 'dialogue-private.webp'
if hardware.exists() and frame.read_bytes() != hardware.read_bytes():
    raise ValueError('Mismatched dialogue hardware')
shutil.copyfile(frame, hardware)
shutil.copyfile(source / 'r08/review/lit.png', out / 'lit.png')
clips = {
    'idle': '03f3f4876ef5212e6ce9d5daec3094aaf72f15bff45b701f1c48a9c9deed212e',
    'unity': '58e46fea6425cdc1801e9d9132554629da8a079c1b6b15f9b31693a4e2527aec',
    'riddle': 'aa5d3ff5868df33cab6db1875ddc5851196c3564f793f42fa055f7e012eec222',
    'berth': 'd6e342a7021b0338b26d8dbfbec0012e09d90c71549f21801feaee13f8d08f45',
    'road': '3d7c3c77ab7e92455254ec10e79b01bae39876af9c36af2b53dbdb1bcbf22c73',
}
lines = []
for key, digest in clips.items():
    filename = key + '.mp4'
    bank = 'r08/review' if key in ('idle', 'unity') else 'live/delivery'
    data = (source / bank / filename).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(filename)
    (out / filename).write_bytes(data)
    if key != 'idle':
        lines.append(dict(id=key, voice=base+filename))
pack = dict(version='r08-scripted', frame='art/dialogue-private.webp',
            lit=base+'lit.png', idle=base+'idle.mp4', lines=lines)
(out / 'manifest.js').write_text('window.SERVANTS_TALKING_HEADS ||= {};\n'
    'window.SERVANTS_TALKING_HEADS["bh-latch"] = ' + json.dumps(pack) + ';\n')
