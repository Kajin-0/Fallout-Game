"""Measure visible body joints in the supplied original sheets.

Picks use the actual uncropped low-resolution source cell. Pivots, scale and
angles come from a locked registration. No alignment step occurs here.
"""
import argparse
from collections import defaultdict
import json
from pathlib import Path

import numpy as np
from banks_io import HEADINGS
from catalog import pairing

JOINT=dict(SR=5,ER=6,WR=7,SL=9,EL=10,WL=11,KR=13,AR=14,KL=17,AL=18)


def views(slope=22.5):
    a=np.deg2rad(np.arange(150,-151,-60))
    b=np.deg2rad(slope)
    return np.array([[[-np.cos(x),np.sin(x),0],
          [np.sin(b)*np.sin(x),np.sin(b)*np.cos(x),-np.cos(b)]] for x in a])


def read_picks(p,ref):
    result={}
    for n,line in enumerate(p.read_text().splitlines(),1):
        if not line.strip() or line.lstrip().startswith('#'):continue
        key,i,view,*values=line.split()
        d=HEADINGS.index(view)
        record=ref[key]['low'][int(i)][d]
        _,_,_,w,h,x,y,m=record[:8]
        if len(values)%3 or not values:
            raise ValueError(f'Incorrect pick count on line {n}')
        row={}
        for j in range(0,len(values),3):
            tag,s,t=values[j:j+3]
            name=tag.rstrip('?')
            point=[float(s),float(t)]
            if name not in JOINT or name in row or not (0<=point[0]<=w and 0<=point[1]<=h):
                raise ValueError(f'Invalid pick on line {n} at {name}')
            row[name]=dict(uv=point,screen=(np.subtract(point,[x,y])/m).tolist(),
                           confidence=.5 if tag.endswith('?') else 1.)
        label=key,int(i),d
        if label in result:raise ValueError(f'Duplicate view on line {n}')
        result[label]=row
    return result


def summary(points):
    if not points:return {'cells':0}
    rows=np.array([v['rms'] for v in points])
    values=np.array([p['distance'] for v in points for p in v['errors'].values()])
    worst=points[int(np.argmax(rows))]
    med,high=np.percentile(rows,[50,95])
    return dict(cells=len(rows),visible=len(values),masked=len(rows)*len(JOINT)-len(values),
                weak=sum(p['confidence']<1. for v in points for p in v['errors'].values()),
                median=float(med),p95=float(high),individual_p95=float(np.percentile(values,95)),
                worst=[worst['action'],worst['source'],worst['heading'],float(rows.max())],
                passed=bool(med<=2. and high<=5.))


def measure(ref,picks,poses,height=1.72):
    rows=[];missing=[]
    cam=views()
    for (k,i,d),row in picks.items():
        frame=None
        if k in poses:
            rule,method=pairing(k,len(ref[k]['low']),len(poses[k]))
            frame=rule[i]
        if frame is None:
            missing.append([k,i,HEADINGS[d]])
            continue
        p=poses[k][frame,:,:3,3]@cam[d].T
        errors={}
        for tag,x in row.items():
            dist=(p[JOINT[tag]]-x['screen'])*100/height
            errors[tag]=dict(confidence=x['confidence'],signed_pct=dist.tolist(),
               distance=float(np.linalg.norm(dist)))
        ds=[v['distance']**2 for v in errors.values()]
        w=[v['confidence'] for v in errors.values()]
        rms=float(np.sqrt(np.average(ds,weights=w)))
        rows.append(dict(action=k,source=i,heading=HEADINGS[d],target=frame,
                         rule=method,errors=errors,rms=rms))
    return dict(method='Weighted RMS per view in percent of standing height. Omitted joints masked. No root adjustment.',
                H=height,original_H_px=64,overall=summary(rows),missing=missing,
                directions={d:summary([v for v in rows if v['heading']==d]) for d in HEADINGS},
                clips={k:summary([v for v in rows if v['action']==k]) for k in sorted({r['action'] for r in rows})},
                results=rows)


def spatial(picks):
    """Independent triangulation from >=3 views for editing guidance.

    Residuals reveal view disagreement. These estimates are never observations
    in the reported projected metric.
    """
    obs=defaultdict(list)
    cam=views()
    for (k,i,d),row in picks.items():
        for tag,r in row.items():
            obs[k,i,tag].append((d,np.sqrt(r['confidence']),np.asarray(r['screen'])))
    out={}
    for (k,i,j),items in obs.items():
        if len(items)<3:continue
        A=np.concatenate([cam[d]*w for d,w,_ in items])
        uv=np.concatenate([pt*w for d,w,pt in items])
        p,_,rank,_=np.linalg.lstsq(A,uv,rcond=None)
        if rank<3:continue
        rms=np.sqrt(((A@p-uv)**2).sum()/sum(w*w for d,w,pt in items))
        out[k,i,j]=p,float(rms)
    return out


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('reference',type=Path)
    p.add_argument('marks',type=Path)
    p.add_argument('poses',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('--spatial',action='store_true')
    a=p.parse_args()
    ref=json.loads(a.reference.read_text())
    data=read_picks(a.marks,ref)
    with np.load(a.poses,allow_pickle=False) as bank:
        pose={k:bank[k] for k in set(k for k,_,_ in data) if k in bank}
    result=measure(ref,data,pose)
    print(result['overall'])
    if a.spatial:
        for (k,i,j),(xyz,err) in spatial(data).items():
            if k not in pose or i>=len(pose[k]):continue
            v=pose[k][i,JOINT[j],:3,3]
            print(k,i,j,'triangulated',np.round(xyz,3),'residual',round(err,3),'current',np.round(v,3))
    a.out.write_text(json.dumps(result,indent=1)+'\n')
