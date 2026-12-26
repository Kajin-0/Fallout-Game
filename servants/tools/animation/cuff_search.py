"""Offline search for a contact-preserving spear arc.

Export explicit elbow and hand cues to the editable score. Replaying those
cues requires no search, no mesh collision solver and no timing changes.
"""
from dataclasses import dataclass
import argparse
from pathlib import Path
from time import monotonic

import numpy as np

from kinetics import turn
from melee import shaft,PROFILES
from project_rig import LockedRig
from props import equipment
from spear_sleeve import configure,clone,replay,KEYS
from surface import Surface
from tracks import load_takes,write_takes,encode


def degrees(x,y):
    return np.degrees(np.arccos(np.clip(x@y,-1,1)))


def unit(v):
    return v/np.linalg.norm(v)


def shortlist(q,k,i,t,n):
    q.restore(k,i,*t[i])
    pole=q.p[6].copy()
    if i==1:
        pole=t.pose[[0,2],6,:3,3].mean(0)
    guide=q.frames[5].copy()
    limits=(.065,.079,.092,.098,.095)
    profile=dict(PROFILES[q.name],elbow_target=(pole,68.),
                 cuff=(guide,limits),solutions=n)
    choices=shaft(q,5,q.notes['grip'],q.prop[2],profile,None,False,True)
    return [None]+[dict(shape=c.shape,frame=c.frame.tolist(),pole=c.pole.tolist()) for c in choices]


@dataclass
class Choice:
    cue:object
    score:float
    hits:dict
    info:dict
    turns:np.ndarray
    hand:np.ndarray
    elbow:np.ndarray


def evaluate(q,k,i,t,opts,mesh):
    q.restore(k,i,*t[i])
    old=q.d.copy()
    elbow=q.p[6].copy()
    wrist=q.p[7].copy()
    current=clone(t)
    configure(q,current,k,i,opts)
    props=equipment(q)
    surface=mesh.snapshot(props[0][props[1]])
    hits={name:r['triangles'] for name,r in surface['crossings'].items()
          if r['triangles'] and ('R' in name or name.startswith('prop'))}
    rel=np.array([q.d[1].T@q.d[5],q.d[5].T@q.d[6],q.d[6].T@q.d[7]])
    bend=degrees(-q.d[7,:,2],unit(q.p[7]-q.p[6]))
    upper=turn(q.d[5],old[5])
    er=np.linalg.norm(q.p[6]-elbow)
    wr=np.linalg.norm(q.p[7]-wrist)
    p99=surface['edge_ratios']['armR']['p99']
    severity=sum(min(v,80)*(.8 if k=='prop_forearmR' else 3.) for k,v in hits.items())
    loss=(1.2*(bend/35.)**2+5.0*(max(bend-36,0)/12.)**2
          +.25*(upper/22.)**2+.39*(er/.065)**2+.3*(wr/.049)**2
          +.31*(turn(q.d[7],old[7])/55.)**2+1.2*max(0.,p99-2.3)**2
          +severity+(.15 if opts else 0.))
    info=dict(bend=round(float(bend),1),elbow_mm=round(float(er*1000),1),
              shape=q.shapes[5],cost=round(float(loss),3),arm99=p99)
    return Choice(opts,float(loss),hits,info,rel,q.d[7].copy(),q.p[6].copy())


def changes(a,b):
    angles=turn(a.turns,b.turns)
    return float((angles**2@[.32,1.,.81])/3600.+
                 np.sum(np.maximum(0,angles-65)**2)/450.+
                 .58*(turn(a.hand,b.hand)/80.)**2)


def solve(q,mesh,k,t,n,start):
    prev=[]
    pool=[]
    scores=None
    links=[]
    cache=[]
    for i in range(len(t)):
        rows=[]
        for cue in shortlist(q,k,i,t,n):
            v=evaluate(q,k,i,t,cue,mesh)
            rows.append(v)
            if len(rows)>13 and sum(not r.hits for r in rows)>=12:break
        clear=[r for r in rows if not r.hits]
        if clear:
            for r in rows:
                if r.hits:r.score+=500.
            if i==8:
                # The landing is shared with Ready, Equip and Throw.
                winner=min(clear,key=lambda r:r.score)
                for r in rows:
                    if r is not winner:r.score+=1000.
            if i==6 and not rows[0].hits:
                for r in rows[1:]:r.score+=1.9
        if i==0:
            scores=np.array([r.score for r in rows])
        else:
            matrix=np.array([[changes(p,r)+r.score for r in rows] for p in prev])+scores[:,None]
            scores=matrix.min(0)
            links.append(matrix.argmin(0))
        pool.append(rows)
        cache.append([dict(v.info,hits=v.hits) for v in rows])
        prev=rows
        print(k,i,len(rows),sum(not r.hits for r in rows),'clear',round(monotonic()-start,1),flush=True)
    branch=[int(scores.argmin())]
    for v in links[::-1]:
        branch.insert(0,int(v[branch[0]]))
    best=[rows[j] for rows,j in zip(pool,branch,strict=True)]
    score=dict(left=q.name=='Combat',right=[row.cue for row in best])
    print(k,branch,[(r.info['bend'],sum(r.hits.values())) for r in best],flush=True)
    return score,dict(samples=cache,branch=branch,cost=float(scores.min()))


def search(masters,old_path,name,out,n):
    start=monotonic()
    q=LockedRig(masters,name)
    mesh=Surface(q)
    before=load_takes(old_path/name)
    selection={}
    traces={}
    results={}
    out.mkdir(parents=True,exist_ok=True)
    for k in KEYS:
        score,record=solve(q,mesh,k,before[k],n,start)
        selection[k]=score
        traces[k]=record
        results[k]=replay(q,before[k],k,score)
    for k,i in [('spear/Equip',9),('spear/Ready',0),('spear/Throw',0)]:
        guide=results[KEYS[0]]
        assert all(np.array_equal(results[a].pose[8],guide.pose[8]) for a in KEYS)
        assert np.array_equal(before[k].pose[i],before[KEYS[0]].pose[8])
        cues=[None]*len(before[k])
        cues[i]=selection[KEYS[0]]['right'][8]
        score=dict(left=False,right=cues)
        selection[k]=score
        results[k]=replay(q,before[k],k,score)
        assert np.array_equal(results[k].pose[i],guide.pose[8])
    (out/'cues.json').write_text(encode(selection)+'\n')
    (out/'trials.json').write_text(encode(traces)+'\n')
    (out/'guard.json').write_text(encode(q.audit())+'\n')
    write_takes(out,results)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('stage')
    p.add_argument('actor')
    p.add_argument('dest',type=Path)
    p.add_argument('--choices',type=int,default=28)
    args=p.parse_args()
    search(args.masters,args.masters/args.stage,args.actor,args.dest,args.choices)
