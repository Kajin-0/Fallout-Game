"""Render the independent procedural pulse into a small RGBA game atlas.

Requires g++, Python 3.11, Pillow and numpy. No reference files are consumed.
In this flight frame X is along the weapon's forward axis, Y transverse, Z up.
"""
import argparse
import ctypes as c
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile
import numpy as np
from PIL import Image

ANGLES=(150,90,30,-30,-90,-150)
ELEV=22.5
ORIGIN=-11
SCALE=5
STATES=[(i,0) for i in range(6)]+[(0,1),(4,2),(5,2)]


def compile_volume(tmp):
    lib=Path(tmp)/'volume.so'
    subprocess.run(['g++','-Wall','-O3','-fopenmp','-std=c++17','-shared',
                    '-fPIC',str(Path(__file__).with_name('pulse_volume.cpp')),'-o',lib],check=True)
    module=c.CDLL(str(lib))
    module.build.argtypes=[c.c_int]*3
    module.build.restype=None
    module.project.argtypes=[c.c_float]*3+[c.c_int]*2+[c.c_float,c.c_int,c.c_void_p]
    module.project.restype=None
    return module


def render(module,yaw,elev=ELEV,center=ORIGIN,scale=12,width=44,height=40,cut=False):
    pixels=np.empty((height*scale,width*scale,6),np.uint8)
    module.project(yaw,elev,center,pixels.shape[1],pixels.shape[0],scale,cut,pixels.ctypes.data)
    return pixels


def bake(module,folder):
    frames=[]
    for phase,variant in STATES:
        module.build(phase,variant,12)
        column=[]
        for yaw in ANGLES:
            raw=render(module,yaw)
            rgba=Image.fromarray(raw[:,:,:4])
            tile=rgba.resize((44*SCALE,40*SCALE),Image.Resampling.LANCZOS)
            # Preserve the true projection of the luminous knot after cropping.
            u=math.radians(yaw)
            x=SCALE*(22-ORIGIN*math.sin(u))
            y=SCALE*(20-ORIGIN*math.sin(math.radians(ELEV))*math.cos(u))
            box=tile.getbbox()
            column.append((tile.crop(box),round(x-box[0],4),round(y-box[1],4)))
        frames.append(column)
    dx=max(t[0].width for col in frames for t in col)+6
    dy=max(t[0].height for col in frames for t in col)+6
    atlas=Image.new('RGBA',(dx*len(frames),dy*6))
    cells=[[] for _ in ANGLES]
    for index,col in enumerate(frames):
        for d,(tile,ax,ay) in enumerate(col):
            left,top=index*dx+3,d*dy+3
            atlas.paste(tile,(left,top))
            cells[d].append([left,top,tile.width,tile.height,ax,ay])
    atlas.save(folder/'volume.png',compress_level=9)
    meta=dict(scale=SCALE,cells=cells,azimuth=ANGLES,elevation=ELEV)
    (folder/'volume.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    dest=parser.parse_args().output
    dest.mkdir(exist_ok=False,parents=True)
    os.environ.setdefault('OMP_NUM_THREADS','4')
    with tempfile.TemporaryDirectory() as tmp:
        bake(compile_volume(tmp),dest)
