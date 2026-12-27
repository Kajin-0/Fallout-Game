"""Incremental review plates for guarded pose banks. No live asset writes."""
import argparse
import ctypes as C
import hashlib
import json
import os
from pathlib import Path
import time

import numpy as np
from PIL import Image,ImageFilter
from bake import Baker,lib,ptr
from banks_io import HEADINGS
from melee_props import equipment
from components import bind
from project_rig import LockedRig
from tracks import digest,encode,file_hash,load_takes,revision


def pack(target,samples,width=2920):
    """Stable shelf order with a transparent margin and lossless validation."""
    planned=[]
    x=y=height=0
    seen={}
    repeated=[]
    for i,(info,im) in sorted(enumerate(samples),key=lambda item:-item[1][1].height):
        signature=hashlib.sha256(im.tobytes()).hexdigest()
        k=(*im.size,signature)
        if k in seen:
            info.update(rect=seen[k][0])
            repeated.append([i,seen[k][1]])
            continue
        w,h=im.width+8,im.height+8
        if w>width:
            raise ValueError('Raster exceeds width')
        if x+w>width:
            x,y,height=0,y+height,0
        rect=[x+4,y+4,im.width,im.height]
        info.update(rect=rect)
        planned.append((rect,im))
        seen[k]=rect,i
        x+=w
        height=max(height,h)
    W=max(r[0]+r[2]+4 for r,_ in planned)
    H=y+height
    assert max(W,H)<=8192,(target,W,H)
    canvas=Image.new('RGBA',(W,H))
    for r,im in planned:
        canvas.paste(im,tuple(r[:2]))
    temp=target.with_suffix('.part.webp')
    canvas.save(temp,'WEBP',lossless=True,method=1,exact=True)
    with Image.open(temp) as check:
        if check.convert('RGBA').tobytes()!=canvas.tobytes():
            raise ValueError('Lossless roundtrip changed image')
    temp.replace(target)
    return dict(file=target.name,sha256=file_hash(target),bytes=target.stat().st_size,
                size=[W,H],repeats=repeated,unique=len(planned),cells=len(samples))


def shadow(q,v,fs,first,cams,shift):
    # Project the actual evaluated triangles using the project's ground light.
    ppm=74.
    size=448
    dest=np.zeros((6,size,size,4),'uint8')
    lib.layer(ptr(v),len(v),ptr(fs),len(fs),first,ptr(cams),C.c_float(ppm),size,ptr(dest),None,C.c_float(0))
    out=[]
    for d,a in enumerate(dest):
        im=Image.fromarray(a)
        x,y,r,b=im.getchannel('A').getbbox()
        if min(x,y,size-r,size-b)<4:
            raise ValueError('Shadow off stage '+str(d))
        x-=3;y-=3;r+=3;b+=3
        cell=im.crop((x,y,r,b)).filter(ImageFilter.GaussianBlur(.83))
        out.append((cell,size//2-x,size//2-y,ppm))
    return out


def receipt(q,b):
    code=Path(__file__).parent
    root=code.parent/'male'
    files=[Path(__file__),code/'project_rig.py',code/'rigid_source.py',code/'melee_props.py',
           root/'bake.py',root/'plates.cpp',root/'hands.py',root/'props.py',root/'camera5.py',
           Path(os.environ['O'])/'plates.so']
    return dict(pixels_per_metre=b.ppm,evaluator={p.name:file_hash(p) for p in files},
                source=q.source.manifest(),weights=q.body_weights,
                texture=hashlib.sha256(b.tex.tobytes()).hexdigest())


def bake(q,b,key,take):
    info=[]
    atlas=[]
    frames=[]
    low=[]
    for i,(pose,row) in enumerate(take):
        q.restore(key,i,pose,row)
        q.accessory=equipment if key.split('/')[0] in ('knife','hammer','stick') else None
        bind(q,row)
        views,_,floor=b.render()
        if abs(float(floor))>1.e-8:
            raise ValueError('Unexpected additional root shift')
        geometry=q.metrics[-1]
        shades=b.render(shadow)
        cells=[]
        for d,((im,x,y,markers),(shade,u,v,ppm)) in enumerate(zip(views,shades,strict=True)):
            a=im.getchannel('A')
            if not a.getbbox() or not a.point(lambda z:255 if z>120 else 0).getbbox():
                raise ValueError('Empty actor')
            metadata=dict(origin=[x,y],ppm=b.ppm,joints=markers,view=HEADINGS[d])
            drop=dict(origin=[u,v],ppm=ppm)
            atlas.extend([(metadata,im),(drop,shade)])
            metadata['shadow']=drop
            cells.append(metadata)
        assert len(cells)==6
        frames.append(cells)
        low.append(geometry['floor'])
        info.append(dict(frame=i,local=geometry['local'],raster=geometry['raster'],
                         height=geometry['height'],lowest=geometry['floor']))
    return dict(frames=frames,samples=info,head_local=max(f['local'] for f in info),
                head_raster=max(f['raster'] for f in info),minimum=min(low)),atlas


def valid(index,sig,folder):
    if not index.exists():return False
    rec=json.loads(index.read_text())
    if rec['signature']!=sig:return False
    target=folder/rec['atlas']['file']
    return target.exists() and file_hash(target)==rec['atlas']['sha256']


def render(masters,folder,output,name,keys,scale=1.):
    start=time.monotonic()
    dest=output/name
    dest.mkdir(exist_ok=True,parents=True)
    actor=folder/name
    takes=load_takes(actor)
    entries=json.loads((actor/'manifest.json').read_text())['entries']
    q=LockedRig(masters,name)
    if name!='Vault':
        assert file_hash(Path(os.environ['O'])/(name+'.image'))==q.source.map_digest
    b=Baker(q)
    b.ppm*=scale
    signature=receipt(q,b)
    cache=frames=0
    for key,take in takes.items():
        if keys and key not in keys:continue
        if not keys and entries[key]['mode']!='new review':continue
        if 'terminal' in take.source or key in ['body/Chest','body/Chunk','body/Ripped','body/Explode']:
            raise ValueError('Refer to the approved terminal runtime effects')
        if entries[key]['mode']=='withheld registration':
            raise ValueError('Unverified motion source')
        stem=key.replace('/','-')
        index=dest/(stem+'.json')
        inputs=[signature,key,revision(take)]
        if any('magazine' in row for row in take.meta):
            inputs.append(file_hash(Path(__file__).with_name('components.py')))
        sig=digest(inputs)
        if valid(index,sig,dest):
            cache+=1
            continue
        result,atlas=bake(q,b,key,take)
        q.audit()
        page=pack(dest/(stem+'-'+sig[:12]+'.webp'),atlas)
        result.update(signature=sig,actor=q.name,key=key,revision=revision(take),
                      atlas=page,clock=entries[key]['clock'],verification=signature)
        tmp=index.with_suffix('.json.new')
        tmp.write_text(encode(result)+'\n')
        tmp.replace(index)
        frames+=len(take)
        print(name,key,len(take)*6,'views',page['bytes'],'bytes',round(time.monotonic()-start,2),flush=True)
    print(name,frames,'rendered keys',cache,'cached actions',round(time.monotonic()-start,3),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for field in ('masters','folder','output'):
        p.add_argument(field,type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--keys',nargs='+')
    p.add_argument('--scale',type=float,default=1.)
    a=p.parse_args()
    for name in a.actors:
        render(a.masters,a.folder,a.output,name,a.keys,a.scale)
