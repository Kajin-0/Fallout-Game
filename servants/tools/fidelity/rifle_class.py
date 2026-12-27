"""Use the same registered held rifle on the one outfit with a legacy fork.

All inherited tracks, including run phases and the last seated walk keys,
retain timing, hand shapes, grip, weapon transform and markers. A local
right-arm solution lets the cuff pass clear of the wider standard stock.
The editable angles rotate the elbow and hand around fixed contact points.
"""
import argparse
import json
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from rig import align
from tracks import load_takes,write_takes,revision,encode,Take

NATIVE={'Idle':15,'Walk':8,'Equip':6,'Raise':5,'RaiseHigh':5,
        'Fire':8,'FireHigh':8,'Run':20,**{'Stop'+str(i):4 for i in range(8)}}
POSES=dict(NATIVE,Dodge=8,Draw=9,Unequip=9)


def correct(m,pivot,axes,values):
    # Rotate a grasp around its socket, then solve the elbow on its circle.
    swivel,a,b,c=values
    R=Rotation.from_rotvec(np.deg2rad(axes @ [a,b,c])).as_matrix()
    s,j,e=m[5:8,:3,3]
    wrist=pivot+R @ (e-pivot)
    x=np.linalg.norm(j-s);y=np.linalg.norm(e-j)
    r=wrist-s;length=np.linalg.norm(r)
    if length>=x+y-.00002 or length<=abs(x-y)+.0002:raise ValueError('Outside arm reach')
    u=r/length
    l=(x*x-y*y+length*length)/(2*length)
    side=j-s-u*((j-s) @ u)
    side=side/np.linalg.norm(side)
    twist=Rotation.from_rotvec(u*np.deg2rad(swivel)).as_matrix()
    elbow=s+u*l+np.sqrt(x*x-l*l)*(twist @ side)
    out=m.copy()
    out[6,:3,3]=elbow
    out[7,:3,3]=wrist
    out[5,:3,:3]=twist @ align(j-s,twist.T @ (elbow-s)) @ m[5,:3,:3]
    out[6,:3,:3]=align(e-j,wrist-elbow) @ m[6,:3,:3]
    out[7,:3,:3]=R @ m[7,:3,:3]
    return out


def fit(take,corrections):
    if not corrections:return take
    pose=take.pose.copy()
    meta=list(take.meta)
    for i,values in corrections.items():
        if i<0 or i>=len(meta) or len(values)!=4 or max(map(abs,values))>24:raise ValueError('Invalid wrist control')
        m,r=take[i]
        p=np.array(r['prop'])
        grip=np.asarray(r['points']['grip'])
        n=correct(m,grip,p[3:].reshape(3,3),values)
        if not np.isfinite(n).all():raise ValueError('Singular pole')
        pose[i]=n
        assert np.array_equal(m[:5],n[:5]) and np.array_equal(m[8:],n[8:])
        old,new=(np.linalg.norm(np.diff(x[5:8,:3,3],axis=0),axis=1) for x in (m,n))
        if not np.allclose(old,new,atol=1e-6,rtol=0):raise ValueError('Length drift')
        points=dict(r['points'],elbow5=n[6,:3,3].tolist(),handA=n[7,:3,3].tolist())
        meta[i]=dict(r,points=points)
    return Take(pose,meta,take.source+' | shared rifle clearance')


def collect(base,dodge,out,controls=None):
    actor='Vault'
    changes={}
    if controls:
        for token,values in json.loads(controls.read_text()).items():
            action,idx=token.split(':')
            if action not in POSES:raise ValueError(token)
            changes.setdefault(action,{})[int(idx)]=values
    entries={}
    takes={}
    for folder,part in ((base,False),(dodge,True)):
        source=folder/actor
        manifest=json.loads((source/'manifest.json').read_text())['entries']
        poses=load_takes(source)
        for action,count in POSES.items():
            if (action=='Dodge')!=part:continue
            key='huntingRifle/'+action
            take=poses[key]
            item=manifest[key]
            if item['mode']=='withheld registration' or len(take)!=count or revision(take)!=item['revision']:
                raise ValueError('Changed or unsupported input '+key)
            if action in NATIVE and item['mode']!='inherited':raise ValueError(key)
            settings=changes.get(action,{})
            take=fit(take,settings)
            entries[key]=dict(item,control_revision=item['revision'],revision=revision(take),clearance=settings)
            takes[key]=take
    target=out/actor
    if target.exists():raise FileExistsError(target)
    write_takes(target,takes)
    (target/'manifest.json').write_text(encode(dict(actor=actor,entries=entries))+'\n')
    print(actor,len(entries),'registered rifle actions',sum(len(v) for v in takes.values()),'poses')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('base','dodge','out'):p.add_argument(k,type=Path)
    p.add_argument('--controls',type=Path)
    collect(**vars(p.parse_args()))
