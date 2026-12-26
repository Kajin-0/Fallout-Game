"""Select a free-arm swivel curve with fixed shoulder, wrist and hold marks.

The optimizer uses adjacent angular velocities and their change, not sprite
agreement. Only rigid rotations of limb segments are admissible. The edit
is a pole angle or two axial angles at each key. Recheck the fitted body's surfaces afterward.
"""
import argparse
from pathlib import Path
from time import monotonic

import numpy as np
from scipy.spatial.transform import Rotation

from kinetics import PARENT
from rig import align,unit
from tracks import LockedRig,load_takes,save_master,revision,create,SCHEMA
from spear_sleeve import clone


def pose(frame,angle):
    m=frame.copy()
    a,b,c=frame[9:12,:3,3]
    p=Rotation.from_rotvec(unit(c-a)*np.deg2rad(angle)).apply(b-a)+a
    fore=align(c-b,c-p)
    m[9,:3,:3]=align(b-a,p-a)@frame[9,:3,:3]
    m[10,:3,3]=p
    m[10:12,:3,:3]=fore@frame[10:12,:3,:3]
    return m


def rotations(m,rest,j=9):
    r=m[:,:,:3,:3]@np.linalg.inv(rest[:,:3,:3])
    local=r[:,PARENT].swapaxes(-1,-2)@r
    return np.concatenate([local[:,j:j+3],r[:,j+1:j+3]],axis=1)


def velocity(a,b,span):
    r=b[None,...]@a[:,None,...].swapaxes(-1,-2)
    vec=Rotation.from_matrix(r.reshape(-1,3,3)).as_rotvec()
    return np.rad2deg(vec.reshape(r.shape[:-2]+(3,)))*85/span


def loss(v):
    speed=np.linalg.norm(v,axis=-1)
    return np.sum((speed/60.)**2*np.array([.78,1.,.78,.65,.54])+
                    3.4*(np.maximum(0.,speed-69)/35.)**2,axis=-1)


def plan(q,t):
    options=[]
    local=[]
    cost=[]
    times=[v['ms'] for v in t.meta]
    # The grip is on the other arm. The unarmed hand never changes shape.
    for i,(m,r) in enumerate(t):
        locked='mount' in r['points'] or i in (0,len(t)-1)
        angles=[0.] if locked else [0.,-5.,5.,-10.,10.,-16.,16.,-22.,22.,-29.,29.,-37.,37.]
        frames=[m if a==0 else pose(m,a) for a in angles]
        distance=np.linalg.norm(np.stack(frames)[:,10,:3,3]-m[10,:3,3],axis=1)
        options.append(angles)
        local.append(rotations(np.stack(frames),q.zero))
        cost.append(.31*(distance/.077)**2+.21*(np.array(angles)/24.)**2+18.*(np.maximum(0.,distance-.112)/.047)**2)
    return optimize(options,local,cost,times)


def optimize(options,local,cost,times):
    v=[velocity(a,b,dt) for a,b,dt in zip(local,local[1:],times)]
    base=loss(v[0])+cost[1][None,:]
    back=[]
    for j in range(1,len(v)):
        delta=v[j][None,:,:]-v[j-1][:,:,None]
        jerk=.28*np.sum((delta/85.)**2,axis=(-1,-2))
        choices=base[:,:,None]+loss(v[j])[None,:,:]+cost[j+1][None,None,:]+jerk
        back.append(choices.argmin(0))
        base=choices.min(0)
    ids=list(map(int,np.unravel_index(np.argmin(base),base.shape)))
    for layer in reversed(back):ids.insert(0,int(layer[ids[0],ids[1]]))
    return [row[i] for row,i in zip(options,ids)]


def axial(frame,pair):
    # Redistribute pronation along the chain while holding the elbow center,
    # fingers, grip, implement and every external landmark exactly in place.
    m=frame.copy()
    for j,degrees in zip((5,6),pair,strict=True):
        if abs(degrees)>24:raise ValueError('Roll outside reviewed range')
        axis=unit(m[j+1,:3,3]-m[j,:3,3])
        m[j,:3,:3]=Rotation.from_rotvec(axis*np.deg2rad(degrees)).as_matrix()@m[j,:3,:3]
    return m


def twist(q,t):
    scale=[0,-9,9,-18,18]
    pairs=[[a,b] for a in scale for b in scale]
    options=[]
    local=[]
    cost=[]
    for i,(m,row) in enumerate(t):
        choices=pairs[:1] if i in (0,len(t)-1) else pairs
        frames=np.stack([axial(m,v) for v in choices])
        options.append(choices)
        local.append(rotations(frames,q.zero,5))
        angles=np.array(choices)/18.
        cost.append(.155*(angles**2).sum(1)+.09*(angles[:,0]-angles[:,1])**2)
    return optimize(options,local,cost,[r['ms'] for r in t.meta])


def apply(t,cues,rolls=None):
    if len(cues)!=len(t) or cues[0] or cues[-1]:raise ValueError('Invalid guard')
    out=clone(t)
    for i,a in enumerate(cues):
        if not a:continue
        if abs(a)>40:raise ValueError('Unreviewed swivel')
        if 'mount' in t.meta[i]['points']:raise ValueError('Cannot displace an active support')
        src=t.pose[i].astype('d')
        frame=pose(src,a)
        row=out.meta[i]
        for key in ('elbow9','palm9','thumb9'):
            if key not in row['points']:continue
            j=10 if key=='elbow9' else 11
            r=frame[j,:3,:3]@np.linalg.inv(src[j,:3,:3])
            p=frame[j,:3,3]+r@(np.array(row['points'][key])-src[j,:3,3])
            row['points'][key]=p.tolist()
        row['swivel_L_deg']=a
        out.pose[i]=frame
    fixed=list(range(9))+list(range(12,20))
    if not np.array_equal(out.pose[:,fixed],t.pose[:,fixed]) or not np.array_equal(out.pose[:,11,:3,3],t.pose[:,11,:3,3]):
        raise ValueError('Moved a fixed joint')
    if rolls is not None:
        if len(t)!=len(rolls) or any(rolls[0]) or any(rolls[-1]):raise ValueError('Changed end condition')
        for i,pair in enumerate(rolls):
            if not any(pair):continue
            out.pose[i]=axial(out.pose[i].astype('d'),pair)
            out.meta[i]['twist_R_deg']=pair
        if (not np.array_equal(out.pose[:,5:8,:3,3],t.pose[:,5:8,:3,3]) or
                not np.array_equal(out.pose[:,7],t.pose[:,7])):raise ValueError('Lost implement')
    out.source='Arm timing study. '+t.source
    return out


def solve(root,base,stage,name):
    t0=monotonic()
    m=root/'masters'
    q=LockedRig(m,name)
    takes=load_takes(m/base/name)
    intent={}
    for key in ('knife/Thrust','knife/Slash'):
        t=takes[key]
        intent[key]=dict(input=revision(t),angle=plan(q,t),roll=twist(q,t))
    path=m/('edits-'+stage)/'profiles'/(name+'.json')
    p=create(path,dict(actor=name,schema=SCHEMA,base=base,curves=intent))
    if p['actor']!=name or p['base']!=base or p['schema']!=SCHEMA:raise ValueError('Invalid retarget layer')
    output={}
    for k,row in p['curves'].items():
        if row['input']!=revision(takes[k]):raise ValueError('Re-evaluate the swivel curve for '+k)
        output[k]=apply(takes[k],row['angle'],row.get('roll'))
        print(name,k,row['angle'],flush=True)
    dest=m/stage/name
    dest.mkdir(exist_ok=True,parents=True)
    save_master(q,dest,{},output,p,output,{},t0)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('base')
    p.add_argument('stage')
    p.add_argument('actors',nargs='+')
    a=p.parse_args()
    for actor in a.actors:solve(a.root,a.base,a.stage,actor)
