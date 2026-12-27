"""Offline search for suit-specific reach, stock clearance and release continuity."""
from pathlib import Path
import argparse
from time import monotonic

import numpy as np
from scipy.stats import qmc

from cuff_search import degrees,unit,changes,Choice
from kinetics import turn
from melee import PROFILES
from props import equipment
from stowing import stow,score
from surface import Surface
from tracks import LockedRig,load_takes,encode,write_takes


def option(mesh,q,raw,index,cue):
    m,t,c=equipment(q)
    snap=mesh.snapshot(m[t])
    hits={k:r['triangles'] for k,r in snap['crossings'].items() if r['triangles']}
    rel=np.array([q.d[1].T@q.d[5],q.d[5].T@q.d[6],q.d[6].T@q.d[7]])
    bend=degrees(-q.d[7,:,2],unit(q.p[7]-q.p[6]))
    _,m0=raw[index]
    prop=np.array(m0['prop'])
    goal=np.linalg.norm(q.prop[1]-prop[:3])
    direction=turn(q.prop[2],prop[3:].reshape(3,3))
    elbow=q.p[6]
    outside=max(.262-elbow[0],0)
    cost=(1.5*(bend/38.)**2+max(0.,bend-36.)**2/54.+(goal/.148)**2+
        .91*(direction/35.)**2+(outside/.055)**2+60*sum(hits.values()))
    info=dict(wrist=round(float(bend),1),shift=round(float(goal),3),
              rotation=round(float(direction),1),elbow=np.round(elbow,3).tolist(),hits=hits)
    return Choice(cue,cost,hits,info,rel,q.d[7].copy(),elbow.copy())


def search(masters,folder,name,out,n):
    start=monotonic()
    q=LockedRig(masters,name)
    mesh=Surface(q)
    k='huntingRifle/Unequip'
    db=load_takes(folder/name)
    profile=PROFILES[name]
    data=score()[k]
    raw=stow(q,db,k,data,profile)
    layers=[];paths=[];stats=[]
    for i in range(4):
        center=np.array([*data['hold'][i],0.])
        amplitude=np.array([.112,.114,.092,24.,41.,52.])
        sampler=qmc.Halton(d=6,seed=323+i)
        tests=np.vstack([center,center+amplitude*(sampler.random(n)*2.-1.)])
        options=[];records=[]
        for cue in tests:
            data['hold'][i]=np.round(cue,6).tolist()
            t=stow(q,db,k,data,profile,sample_index=i)
            q.restore(k,i,*t[0])
            row=option(mesh,q,raw,i,data['hold'][i])
            records.append(dict(row.info,control=row.cue,cost=row.score))
            if not row.hits:
                options.append(row)
            if len(options)>=13 and sum(v.info['wrist']<38 for v in options)>=4:break
        if not options:
            raise RuntimeError(f"No clear path for {name} at key {i}")
        print(name,i,len(options),len(records),min(v.info['wrist'] for v in options),
              round(monotonic()-start,2),flush=True)
        if not i:costs=np.array([r.score for r in options])
        else:
            def distance(a,b):
                jump=np.linalg.norm(a.elbow-b.elbow)
                return .57*changes(a,b)+max(0.,jump-.185)**2/.014
            table=costs[:,None]+np.array([[distance(a,b)+b.score for b in options] for a in layers[-1]])
            costs=table.min(0)
            paths.append(table.argmin(0))
        layers.append(options)
        stats.append(records)
    ids=[int(costs.argmin())]
    for p in paths[::-1]:ids.insert(0,int(p[ids[0]]))
    controls={}
    for i,r in enumerate(ids):
        controls[str(i)]=data['hold'][i]=layers[i][r].cue
    t=stow(q,db,k,data,profile)
    after=[]
    for i in range(4):
        q.restore(k,i,*t[i])
        after.append(option(mesh,q,raw,i,data['hold'][i]).info)
    write_takes(out,{k:t})
    print(name,'selected',[(r['wrist'],r['hits']) for r in after],flush=True)
    for f,v in [('choices',controls),('trials',stats),('selected',after),('guard',q.audit())]:
        (out/(f+'.json')).write_text(encode(v)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for field in ('masters','folder'):p.add_argument(field,type=Path)
    p.add_argument('name')
    p.add_argument('out',type=Path)
    p.add_argument('--n',type=int,default=88)
    search(**vars(p.parse_args()))
