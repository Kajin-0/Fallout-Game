"""Author a compact arm override from fixed-grip, two-link elbow trials.

Keep both weapon sockets, trunk and shoulder pivots exact. The score lives
outside the animation bank, so it survives unrelated score changes.
"""
from itertools import product
from pathlib import Path
from time import monotonic
import argparse
import numpy as np
from scipy.spatial.transform import Rotation

from cuff_search import evaluate,changes,shortlist
from project_rig import LockedRig
from spear_sleeve import clone,configure
from surface import Surface
from tracks import load_takes,write_takes,encode
from rig import unit,rot
import hands


def apply(q,t,key,options):
    if len(options)!=len(t):
        raise ValueError('Frame count changed')
    out=clone(t)
    for i,entry in enumerate(options):
        if entry:
            configure(q,out,key,i,entry)
    keep=[0,1,2,3,4,*range(8,20)]
    assert np.array_equal(out.pose[:,keep],t.pose[:,keep])
    for a,b in zip(t.meta,out.meta):
        assert a['prop']==b['prop']
        for k in ('muzzle','tip','grip','mount','support','butt'):
            assert a['points'].get(k)==b['points'].get(k)
    return out


def elbows(q,k,t,i,wide=False):
    q.restore(k,i,*t[i])
    yield None
    if q.prop is None or 'grip' not in q.notes:return
    a,b,c=q.p[5:8].copy()
    base=q.frames[5].copy()
    kind=q.shapes[5]
    points=q.notes['grip'].copy()
    sequence=[5,-5,10,-10,16,-16,23,-23,31,-31,41,-41]
    if wide:sequence+=[52,-52,66,-66]
    solutions=[]
    for twist,pole in product(([0,8,-8,15,-15] if wide else [0]),[0]+sequence):
        if not (twist or pole):continue
        m=base@rot(z=twist)
        end=points-m@hands.spec(q.name,1,kind)[1]
        g=a+Rotation.from_rotvec(unit(end-a)*np.deg2rad(pole)).apply(b-a)
        q.limb(5,end,g,np.eye(3))
        if np.linalg.norm(q.p[7]-end)>1.e-6:continue
        solutions.append(dict(shape=kind,frame=m.tolist(),pole=g.tolist()))
    yield from solutions


def tune(q,mesh,key,t,ids,wide,cap):
    result=[None]*len(t)
    stats=[]
    start=monotonic()
    prev=[]
    paths=[]
    layers=[]
    active=[i for i,r in enumerate(t.meta) if r.get('prop') is not None]
    if not active or active!=list(range(active[0],active[-1]+1)):
        raise ValueError('Expected one continuous interval with the prop in hand')
    for i in active:
        cues=[None] if i not in ids else list(elbows(q,key,t,i,wide))
        if key.startswith('spear/') and i in ids:
            cues+=shortlist(q,key,i,t,cap)[1:]
        row=[]
        for opt in cues:
            v=evaluate(q,key,i,t,opt,mesh)
            row.append(v)
            if len(row)>=cap or sum(not r.hits for r in row)>=6:break
        n=sum(not r.hits for r in row)
        for r in row:
            if r.hits and n:r.score+=500.
        if not prev:
            costs=np.array([r.score for r in row])
        else:
            C=np.array([[r.score+1.8*changes(p,r) for r in row] for p in prev])
            C+=costs[:,None]
            paths.append(C.argmin(0))
            costs=C.min(0)
        prev=row
        layers.append(row)
        stats.append([dict(r.info,hits=r.hits) for r in row])
        print(q.name,key,i,'clear',n,'of',len(row),round(monotonic()-start,1),flush=True)
    indices=[int(costs.argmin())]
    for path in reversed(paths):
        indices.insert(0,int(path[indices[0]]))
    chosen=[r[i] for r,i in zip(layers,indices)]
    result[active[0]:active[-1]+1]=[r.cue for r in chosen]
    print(q.name,key,[(r.info['bend'],sum(r.hits.values())) for r in chosen],flush=True)
    return result,dict(first=active[0],trials=stats,selected=indices)


def main():
    p=argparse.ArgumentParser()
    for field in ('masters','input','out'):p.add_argument(field,type=Path)
    p.add_argument('actor')
    p.add_argument('key')
    p.add_argument('ids',nargs='*',type=int)
    p.add_argument('--wide',action='store_true')
    p.add_argument('--cap',type=int,default=34)
    args=p.parse_args()
    q=LockedRig(args.masters,args.actor)
    t=load_takes(args.input/args.actor)[args.key]
    opts,report=tune(q,Surface(q),args.key,t,args.ids or range(len(t)),args.wide,args.cap)
    clip=apply(q,t,args.key,opts)
    args.out.mkdir(parents=True,exist_ok=True)
    write_takes(args.out,{args.key:clip})
    for f,r in [('stats',report),('choices',opts),('guard',q.audit())]:
        (args.out/(f+'.json')).write_text(encode(r)+'\n')


if __name__=='__main__':main()
