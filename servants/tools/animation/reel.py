"""Typesetting and bounded silent video streams for private review."""
from pathlib import Path
from functools import lru_cache
from contextlib import contextmanager
import hashlib
import os
import subprocess

from PIL import Image,ImageDraw,ImageFont

PAPER='#f2f4ee'
SOFT='#b1c3c8'
STEEL='#738993'
WASH='#1e303b'
LINE='#31444d'
DARK='#0f1b23'
BAY='#17252e'
MINT='#74e3ce'
GOLD='#f2bd73'
ROSE='#f19987'
SIZE=(1536,864)


@lru_cache(maxsize=50)
def font(size,role='text'):
    files={'mono':'dejavu/DejaVuSansMono.ttf','strong':'lato/Lato-Bold.ttf',
           'text':'lato/Lato-Regular.ttf','title':'lato/Lato-Heavy.ttf'}
    return ImageFont.truetype(str(Path('/usr/share/fonts/truetype')/files[role]),size)


def label(g,x,y,s,size=18,color=PAPER,role='text',align='lm',limit=None):
    face=font(size,role)
    if limit:
        while face.getlength(s)>limit and size>12:
            size-=1
            face=font(size,role)
        if face.getlength(s)>limit:raise ValueError('Caption overflow '+s)
    g.text((x,y),s,fill=color,font=face,anchor=align)


def page(title,section,right):
    im=Image.new('RGB',SIZE,DARK)
    g=ImageDraw.Draw(im)
    g.rounded_rectangle((48,30,111,72),radius=7,fill=GOLD)
    label(g,79,51,'A01',23,DARK,'title','mm')
    label(g,137,51,title,34,PAPER,'title',limit=790)
    label(g,1488,40,section,15,MINT,'mono','rm',510)
    label(g,1488,66,right,17,SOFT,'strong','rm',510)
    g.line((48,99,1488,99),LINE,width=2)
    return im


def ffmpeg(*args):
    return [os.environ['FFMPEG'],'-v','error','-nostdin','-threads','1','-filter_threads','1',*map(str,args)]


def digest(file):
    with Path(file).open('rb') as src:
        return hashlib.file_digest(src,'sha256').hexdigest()


@contextmanager
def decode(path,size):
    command=ffmpeg('-i',path,'-an','-map','0:v:0','-pix_fmt','rgb24','-threads','1','-f','rawvideo','-')
    proc=subprocess.Popen(command,stdout=subprocess.PIPE)
    def frame():
        n=size[0]*size[1]*3
        raw=proc.stdout.read(n)
        if len(raw)!=n:raise EOFError((len(raw),n))
        return Image.frombytes('RGB',size,raw)
    try:
        yield frame
        if proc.stdout.read(1):raise ValueError('Unexpected tail frames')
        if proc.wait(timeout=20)!=0:raise ValueError('Decode failed')
    finally:
        proc.stdout.close()
        if proc.poll() is None:proc.kill();proc.wait()


@contextmanager
def encode(path,fps,size=SIZE,crf=16,threads=2):
    path=Path(path)
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix('.part.mp4')
    command=ffmpeg('-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size[0]}x{size[1]}','-r',fps,
                   '-i','-','-an','-map_metadata','-1','-c:v','libx264','-threads',threads,
                   '-preset','veryfast','-crf',crf,'-pix_fmt','yuv420p','-movflags','+faststart',tmp)
    proc=subprocess.Popen(command,stdin=subprocess.PIPE)
    def add(im):
        if im.size!=size:raise ValueError(im.size)
        proc.stdin.write(im.convert('RGB').tobytes() if im.mode!='RGB' else im.tobytes())
    try:
        yield add
        proc.stdin.close()
        if proc.wait(timeout=35)!=0:raise RuntimeError('Encode failed')
        tmp.replace(path)
    finally:
        if proc.poll() is None:proc.kill();proc.wait()


def verify(path,n,fps,size=SIZE):
    # Decode through the last frame. Check time base and each PTS.
    cmd=ffmpeg('-i',path,'-map','0:v:0','-threads',1,'-f','framecrc','-')
    crc=subprocess.check_output(cmd,text=True,timeout=500)
    rows=[x for x in crc.splitlines() if x and not x.startswith('#')]
    stamps=[int(x.split(',')[2]) for x in rows]
    if stamps!=list(range(n)):raise ValueError(('frame mismatch',n,len(rows)))
    if (f'#tb 0: 1/{fps}' not in crc or
            f'#dimensions 0: {size[0]}x{size[1]}' not in crc):
        raise ValueError(crc[:150])
    return dict(file=path.name,sha256=digest(path),bytes=path.stat().st_size,
                frames=len(rows),seconds=n/fps,size=size,fps=fps,
                decoded=hashlib.sha256(crc.encode()).hexdigest())
