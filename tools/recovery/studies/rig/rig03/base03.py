"""Shared paths, native registration, measurements and offline harness."""
import sys,os,json,math,io,base64
from pathlib import Path
from functools import lru_cache
HERE=Path(__file__).resolve().parent
R2=HERE.parent/'rig02'
R1=HERE.parent/'rig01'
ROOT=HERE.parents[1]
sys.path.extend([str(R2),str(R1)])
from common import read,save,sha,chromium,page,point,click,current,HEAD
import score as locked
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
INPUT=HERE/'input'
SRC=INPUT/'Male_t51b_walk_trans.png'
REF=ROOT/'references/actors/walk-detail.webp'
keys=[d+str(i+1) for d in HEAD for i in range(8)]
PF=[(k,k[:-1],int(k[-1])-1) for k in keys]
S=202/317
V=[(42,-40),(84,0),(42,40),(-42,40),(-84,0),(-42,-40)]
ST=np.ones((3,3))
def directory(p):
    p=Path(p);p.mkdir(exist_ok=True,parents=True);return p
def db(out):
    for d in ['atlases','checks','evidence','ai-pilot']:directory(out/d)
def source_crop(d,i):
    x=round(52.875+105.4*i)-52;y=round(147.5*HEAD.index(d))
    return Image.open(REF).convert('RGBA').crop((x,y,x+104,y+148))
def iou(a,b):
    return float((a&b).sum()/(a|b).sum())
def mask(im):return np.asarray(im)[...,3]>=128
@lru_cache(None)
def ref(k):return locked.walk(k[:-1],int(k[-1])-1)
def b64(data):return Image.open(io.BytesIO(base64.b64decode(data.split(',')[-1]))).convert('RGBA')
def tile(im,d,i,w=320,h=272):
    x=i*w;y=HEAD.index(d)*h
    return im.crop((x,y,x+w,y+h))
def paste(g,im,x,y):
    g.paste(im,(x,y),im if im.mode=='RGBA' else None)
def font(sz=15):
    return ImageFont.truetype(str(ROOT/'dist/art/panel.ttf'),sz)
def label(g,x,y,msg,sz=16,color='#e3c38f'):
    ImageDraw.Draw(g).text((x,y),msg,fill=color,font=font(sz))
def old02(folder,d,i):
    import pack
    key=f'w148{HEAD.index(d)}{HEAD.index(d)}{i//4}'
    im,pts=pack.get(folder,'armor',key,(i%4)*80)
    return im.crop((0,0,320,272)),pts
def old01(folder,d,i):
    return Image.open(folder/'atlases'/f'armor-{d}.webp').convert('RGBA').crop(((i+1)*320,0,(i+2)*320,272))
def save_atlas(out,name,frames):
    a=Image.new('RGBA',(320*8,272*6))
    for j,k in enumerate(keys):
        t=frames[k]
        assert t.size==(320,272) and t.mode=='RGBA'
        a.paste(t,(j%8*320,j//8*272))
    p=out/'atlases'/(name+'.png')
    a.save(p,compress_level=5)
    assert np.array_equal(a,Image.open(p))
    return dict(sha256=sha(p),bytes=p.stat().st_size,size=a.size,file=p.name)
