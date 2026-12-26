"""Read-only view audit for hands, forearms, feet and equipment.

Separate a hidden surface from a missing hand. Each physical hand is also
projected in isolation. The on-screen mask is the accepted depth test on
the full assembled rig. No registration offsets are estimated.
"""
from argparse import ArgumentParser
import ctypes as C
from pathlib import Path
from time import monotonic
import os

import numpy as np
from PIL import Image
from banks_io import HEADINGS
from camera5 import basis
from components import bind
import hands
from melee_props import equipment as study
from props import equipment
from registered_views import alpha_mask,iou
from review_io import Reader
from surface import Surface
from tracks import LockedRig,encode,load_takes,file_hash

N=768
PPM=128
ORIGIN=(N//2,N//2+PPM)
LABELS=['none','body','armR','armL','handR','handL','item','bootR','bootL']
BITS={tag:1<<(i-1) for i,tag in enumerate(LABELS) if i>1}

lib=C.CDLL(str(Path(os.environ['O'])/'visibility.so'))
fn=lib.visibility
P=C.c_void_p
fn.argtypes=[P,C.c_int,P,C.c_int,P,P,C.c_int,C.c_int,P,P]
fn.restype=C.c_int


def ptr(a):
    assert a.flags.c_contiguous
    return P(a.ctypes.data)


def render(points,triangles,classes,cameras):
    v,f,lab,cam=[np.ascontiguousarray(u,dtype=t) for u,t in zip(
        [points,triangles,classes,cameras],['f','i','B','f'],strict=True)]
    if f.shape!=(len(lab),3) or v.shape!=(len(v),3) or cam.shape!=(6,3):
        raise ValueError('Unexpected classification array')
    front=np.zeros((6,N,N),'B')
    isolated=np.zeros_like(front)
    rc=fn(ptr(v),len(v),ptr(f),len(f),ptr(lab),ptr(cam),N,PPM,ptr(front),ptr(isolated))
    if rc:raise ValueError('Visibility pass '+str(rc))
    return front,isolated


def test():
    v=np.array([[-.2,0,.7],[.2,0,.7],[.2,0,1.27]])
    axes=np.tile([0,1,0],(6,1))
    f=np.arange(6).reshape(2,3)
    for near in [True,False]:
        a,b=render(np.vstack([v,v+[0,.1 if near else -.1,0]]),f,[5,1],axes)
        for i in range(6):
            assert (b[i]==BITS['handL']).sum()>1200
            assert not (a[i]==(5 if near else 1)).any()
            assert np.array_equal(a[i]>0,b[i]>0)
    try:render(v,[[1,2,3]],[1],axes)
    except ValueError:pass
    else:raise AssertionError('Missing triangle order guard')


def zones(q):
    # The protected attachment is a passive occluder. Do not use it for
    # fitting or assign any kind of articulated influence to the face.
    classes=np.ones(len(q.faces),'B')
    for group,j in [('armR',5),('armL',9),('bootR',14),('bootL',18)]:
        ok=np.zeros(len(q.source.v),bool)
        ok[q.source.body]=q.w[:,j:j+2].sum(1)>.68
        classes[ok[q.faces].all(1)]=LABELS.index(group)
    return classes


def depth(q,classes):
    v=q.deform()
    meshes=[v]
    polys=[q.faces]
    ids=[classes]
    def append(tag,part):
        new,t=part[:2]
        polys.append(t+sum(map(len,meshes)))
        meshes.append(new)
        ids.append(np.full(len(t),LABELS.index(tag),'B'))
    append('handR',hands.posed(q,5))
    append('handL',hands.posed(q,9))
    if q.prop is not None:append('item',equipment(q))
    return render(np.vstack(meshes),np.vstack(polys),np.concatenate(ids),basis(q.override)[0])


def stats(front,isolated,target):
    visible=np.bincount(front.ravel(),minlength=9)
    masks=np.bincount(isolated.ravel(),minlength=256)
    parts={}
    for tag,bit in BITS.items():
        count=int(masks[(np.arange(256)&bit)!=0].sum())
        if not count:continue
        idx=LABELS.index(tag)
        n=int(visible[idx])
        assert n<=count
        parts[tag]=dict(visible=n,all=count,fraction=round(n/count,6))
        if tag in ('handL','handR','item'):
            y,x=np.where(front==idx)
            if n:
                parts[tag].update(centre_m=[round((x.mean()-ORIGIN[0])/PPM,5),
                    round((y.mean()-ORIGIN[1])/PPM,5)],in_plate=round(float(target[y,x].mean()),5))
    return dict(iou=iou(front!=0,target),parts=parts)


def audit(root,dest,subjects,clips,stage='collection-5'):
    tic=monotonic()
    db=Reader(root/'review/Inspector')
    out=dest
    out.mkdir(exist_ok=True,parents=True)
    for name in subjects:
        q=LockedRig(root/'masters',name)
        labels=zones(q)
        evaluator=Surface(q)
        src=root/'masters'/stage/name
        takes=load_takes(src)
        results={}
        for key in clips:
            frames=[]
            cells=db.rows(name,key,'new')
            for i,((m,r),rows) in enumerate(zip(takes[key],cells,strict=True)):
                q.restore(key,i,m,r)
                q.accessory=study if key.split('/')[0] in ('knife','hammer','stick') else None
                bind(q,r)
                a,b=depth(q,labels)
                prop=equipment(q) if q.prop is not None else None
                surf=evaluator.snapshot(prop[0][prop[1]] if prop is not None else None)
                hit={k:v['triangles'] for k,v in surf['crossings'].items() if v['triangles']}
                poses=[]
                for d,(front,all_parts,cell) in enumerate(zip(a,b,rows,strict=True)):
                    target=alpha_mask(db.frame(cell),PPM,ORIGIN,(N,N))
                    value=stats(front,all_parts,target)
                    value.update(view=HEADINGS[d])
                    poses.append(value)
                if key in ('pistol/Idle','pistol/Sleeve'):
                    im=Image.fromarray(np.hstack(a))
                    im.save(out/(name+'-'+str(i)+'.png'))
                frames.append(dict(index=i,classes=poses,crossing=hit,hand=r['hands'],head=q.metrics[-1]['local']))
            summary=[v for fr in frames for v in fr['classes']]
            disappear={p:sum(v['parts'].get(p,{}).get('visible')==0 for v in summary)
                       for p in ['handL','handR','armL','armR','item']}
            whole=[(i,v['view']) for i,row in enumerate(frames) for v in row['classes']
                   if not v['parts']['handL']['visible'] and not v['parts']['armL']['visible']]
            minimum=min(v['iou'] for v in summary)
            results[key]=dict(frames=frames,occluded=disappear,armL_hidden=whole,minimum_iou=minimum)
            print(name,key,len(summary),'min IOU',round(minimum,4),disappear,'all L',len(whole),
                  'cross',sum(bool(f['crossing']) for f in frames),round(monotonic()-tic,2),flush=True)
        gate=q.audit()
        gate.pop('samples')
        record=dict(registered=file_hash(src/'SHA256SUMS'),seals=gate,ppm=PPM,size=N,origin=ORIGIN,labels=LABELS,
            note='Visibility at the rig depth buffer. In-plate overlap is with the complete game or study silhouette. It is not proof of visible hand identity.',
            takes=results)
        (out/(name+'.json')).write_text(encode(record)+'\n')


if __name__=='__main__':
    test()
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('dest',type=Path)
    p.add_argument('subjects',nargs='+')
    p.add_argument('--stage',default='collection-5')
    p.add_argument('--clips',nargs='+',default=['pistol/Idle'])
    audit(**vars(p.parse_args()))
