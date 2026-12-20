"""Project all identity spans inside the true expanded rectangles.

Only the comparison data from the parent are translated. The new stencils
are made by the original projector against the real new decoded sprites.
"""
import base64
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
import zlib
import banks
import registry
import visibility as engine

O = banks.O
logs = banks.logs
base = O/'parent-index'
base.mkdir(exist_ok=True)
page = base/'identity-data.js'
if not page.exists():
    page.write_bytes(subprocess.check_output(['git','show',os.environ['PIN']+':servants/engine/identity-data.js']))
original = engine.read_index
tables = Path('engine/frames.js').read_text()
def read(key):
    return json.JSONDecoder().raw_decode(tables.split('const '+key+'=')[1])[0]


def sites(name):
    # Keep both lookups available even for run frames.
    registry.runs,registry.runSheets = banks.runsets,banks.roads
    human,run=read('humanFrames')[name],read('runCells')[name]
    for key,m,meta,ppm,rows in registry.frames(name):
        if key.isdigit():
            yield key,m,meta,ppm,rows,rows
            continue
        motion,frame=key.split(':')
        if motion.endswith('/Run'):
            cells=run[motion.split('/')[0]][int(frame)]
            ids=banks.roads
        else:
            cells=human[motion][int(frame)]
            ids=banks.files
        rects=[[ids[r[0]][4:],*r[1:7]] for r in cells]
        for a,b in zip(rows,rects):
            assert a[0]==b[0] and a[1]+a[5]==b[1]+b[5] and a[2]+a[6]==b[2]+b[6]
        yield key,m,meta,ppm,rects,rows


def frames(name):
    for row in sites(name):
        yield row[:5]


def translate(buf,dx,dy):
    if not (dx or dy):
        return buf
    out=bytearray(buf)
    x,y=struct.unpack_from('<hh',buf)
    struct.pack_into('<hh',out,0,x+16*dx,y+16*dy)
    at=6
    for i in range(3):
        count=struct.unpack_from('<H',buf,at)[0]
        at+=2
        for j in range(count):
            x,y=struct.unpack_from('<HH',buf,at)
            struct.pack_into('<HH',out,at,x+dx,y+dy)
            at+=6
    assert at==len(out)
    return bytes(out)


def compare(name):
    heads,data=original(base)
    shifts={}
    for key,_,_,_,new,old in sites(name):
        for d,(b,a) in enumerate(zip(new,old)):
            if a==b:
                continue
            dx,dy=b[5]-a[5],b[6]-a[6]
            assert dx>=0 and dy>=0 and b[3]>=a[3]+dx and b[4]>=a[4]+dy
            data[name][key][d]=translate(data[name][key][d],dx,dy)
            shifts[key+'@'+str(d)]=[a,b]
    (logs/(name+'-room.json')).write_text(json.dumps(shifts))
    return heads,data


def lower():
    import metal_check
    # Encode the translated reference with the same run-length format.
    _,data=compare('Metal')
    buf=bytearray()
    table={}
    for k,vs in data['Metal'].items():
        row=table[k]=[]
        for v in vs:
            row.extend([0,len(buf)])
            buf+=v
    temp=O/'old-metal.js'
    temp.write_text('a\nb\nindex='+json.dumps(dict(Metal=table))+';\nspans='+
                    json.dumps(base64.b64encode(zlib.compress(buf)).decode())+';\n')
    metal_check.Rig=lambda name:engine.bind(name)[0]
    metal_check.frames=frames
    metal_check.audit(temp)


if __name__=='__main__':
    engine.frames=frames
    name=sys.argv[1]
    if name=='lower':
        lower()
    else:
        engine.read_index=lambda _:compare(name)
        engine.build(name)
