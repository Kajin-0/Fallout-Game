"""Pose-space diagnostics. Rigid transforms, event sockets and elbow planes.

Clearance scores use the segment between the pelvis and the neck anchor as
a reproducible thorax axis. These are review locators, not penetration proof.
"""
import argparse
import json
from pathlib import Path

import numpy as np

PARENT=[0,0,1,2,1,4,5,6,1,8,9,10,0,12,13,14,0,16,17,18]


def normalize(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-8)


def turn(a,b):
    return np.rad2deg(np.arccos(np.clip((np.sum(a*b,axis=(-1,-2))-1)*.5,-1,1)))


def angle(a,b):
    return np.rad2deg(np.arccos(np.clip(np.sum(normalize(a)*normalize(b),axis=-1),-1,1)))


def axis_distance(a,b,c,d):
    """Continuous closest distance between line segments, with end caps."""
    length=lambda a:np.einsum('...i,...i->...',a,a)
    dot=lambda a,b:np.einsum('...i,...i->...',a,b)
    def to(p,x,u):
        q=np.clip(dot(p-x,u)/np.maximum(length(u),1e-10),0,1)
        return length(p-(x+q[...,None]*u))
    u=b-a
    v=d-c
    bound=np.minimum.reduce([to(a,c,v),to(b,c,v),to(c,a,u),to(d,a,u)])
    uu=length(u);vv=length(v);uv=dot(u,v)
    s=dot(c-a,u);t=dot(c-a,v)
    denom=uu*vv-uv*uv
    inv=1./np.maximum(denom,1e-10)
    x=(s*vv-t*uv)*inv
    y=(s*uv-t*uu)*inv
    valid=(x>0)&(x<1)&(y>0)&(y<1)&(denom>1.e-10)
    interior=length(a-c+x[...,None]*u-y[...,None]*v)
    return np.sqrt(np.where(valid,np.minimum(bound,interior),bound))


def series(m,rest,rows):
    p=m[:,:,:3,3]
    zero=np.asarray(rest['pose'])[:,:3,:3]
    d=m[:,:,:3,:3]@np.linalg.inv(zero)
    local=d[:,PARENT].swapaxes(-1,-2)@d
    out={}
    def each(k,v):
        out[k]=[round(float(x),5) for x in v]
    for source,action in ((local,'local'),(d,'world')):
        turns=np.vstack([np.zeros((1,20)),turn(source[1:],source[:-1])])
        for j in (0,1,4,5,6,7,8,9,10,11,12,13,14,16,17,18):
            each(action+'_'+rest['names'][j],turns[:,j])
    for j,sign in ((5,'R'),(9,'L')):
        fore=p[:,j+2]-p[:,j+1]
        upper=p[:,j+1]-p[:,j]
        each('wrist_'+sign,angle(-d[:,j+2,:,2],fore))
        each('elbow_'+sign,angle(upper,fore))
        each('wrist_travel_mm_'+sign,
             np.r_[0,np.linalg.norm(np.diff(p[:,j+2],axis=0),axis=-1)*1000])
        each('forearm_clearance_mm_'+sign,1000*axis_distance(p[:,j+1],p[:,j+2],p[:,0],p[:,2]))
        each('shoulder_chest_'+sign,turn(d[:,j-1],d[:,1]))
        leg=12 if j==5 else 16
        each('knee_'+sign,angle(p[:,leg+1]-p[:,leg],p[:,leg+2]-p[:,leg+1]))
        each('ankle_travel_mm_'+sign,np.r_[0,np.linalg.norm(np.diff(p[:,leg+2],axis=0),axis=-1)*1000])
        each('boot_sole_pitch_'+sign,np.rad2deg(np.arcsin(np.clip(d[:,leg+2,2,1],-1,1))))
    each('forearm_pair_mm',1000*axis_distance(p[:,6],p[:,7],p[:,10],p[:,11]))
    each('knee_pair_mm',1000*np.linalg.norm(p[:,13]-p[:,17],axis=-1))
    each('pelvis_travel_mm',np.r_[0,1000*np.linalg.norm(np.diff(p[:,0],axis=0),axis=-1)])
    each('pelvis_height_mm',1000*p[:,0,2])
    each('chest_twist',turn(d[:,0],d[:,1]))
    prop=[r.get('points',{}) for r in rows]
    ends=[('tip' if 'tip' in r else 'muzzle') for r in prop]
    valid=[i for i,(r,end) in enumerate(zip(prop,ends)) if 'butt' in r and end in r]
    if valid:
        a=np.array([prop[i]['butt'] for i in valid])
        b=np.array([prop[i][ends[i]] for i in valid])
        value=1000*axis_distance(a,b,p[valid,0],p[valid,2])
        out['shaft_clearance_mm']=[None]*len(prop)
        for i,v in zip(valid,value):out['shaft_clearance_mm'][i]=round(float(v),5)
    return out


def rank(data,field,count,low=False):
    rows=[]
    for k,ob in data.items():
        r=[(v,i) for i,v in enumerate(ob.get(field,())) if v is not None]
        if r:
            v,i=(min if low else max)(r)
            rows.append((v,k,i))
    return sorted(rows,reverse=not low)[:count]


def run(src,target):
    target.mkdir(parents=True,exist_ok=True)
    info=json.loads((src/'takes.json').read_text())
    rest=json.loads((src/'rest.json').read_text())
    with np.load(src/'poses.npz') as archive:
        result={k:series(archive[k].astype(float),rest,v['meta']) for k,v in info.items()}
    (target/(src.name+'.json')).write_text(json.dumps(result,separators=(',',':'))+'\n')
    fields=sorted({f for d in result.values() for f in d})
    leaders={k:rank(result,k,25,('clearance' in k or 'pair' in k)) for k in fields}
    (target/(src.name+'-rank.json')).write_text(json.dumps(leaders,indent=1)+'\n')
    print(src.name,len(info),sum(len(t['meta']) for t in info.values()),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('target',type=Path)
    p.add_argument('folders',nargs='+',type=Path)
    a=p.parse_args()
    for src in a.folders:run(src,a.target)
