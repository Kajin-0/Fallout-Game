"""Signed swivel about a fixed shoulder/wrist segment, with mesh vetoes.

Only a single angle per corrected elbow is stored. This leaves hold sockets,
clock, shaft axis, leg contacts and character-specific shoulder paths editable.
"""
from pathlib import Path
from time import monotonic
import argparse
import json
import numpy as np
from scipy.spatial.transform import Rotation

from rig import unit,align
from kinetics import turn,angle,PARENT
from tracks import load_takes,LockedRig,encode
from surface import Surface
from spear_sleeve import settle_arm,clone
from props import equipment


def swivel(q,t,key,i,j,degrees):
    q.restore(key,i,*t[i])
    q.stored=None
    g=q.p[j+2].copy()
    axis=unit(g-q.p[j])
    delta=Rotation.from_rotvec(np.deg2rad(degrees)*axis).as_matrix()
    pole=q.p[j]+delta@(q.p[j+1]-q.p[j])
    fore=unit(g-q.p[j+1])
    frame=q.frames[j].copy()
    lock=('grip' if j==5 else 'mount') in q.notes
    q.limb(j,g,pole,np.eye(3))
    if not lock:frame=align(fore,unit(g-q.p[j+1]))@frame
    q.mount(j,frame,q.shapes[j])
    if np.linalg.norm(q.p[j+2]-g)>.00001:raise ValueError('wrist moved')
    settle_arm(q,t,i,j)
    q.restore(key,i,*t[i])


def replay(q,t,key,controls):
    for s,arms in controls.items():
        for j,amount in arms.items():
            swivel(q,t,key,int(s),int(j),amount)
    return t


def evaluate(q,mesh,t,k,i,j,offset):
    trial=clone(t)
    swivel(q,trial,k,i,j,offset)
    bend=float(angle(-q.d[j+2,:,2],q.p[j+2]-q.p[j+1]))
    if bend>47:return None
    prop=equipment(q) if q.prop is not None else None
    r=mesh.snapshot(prop[0][prop[1]] if prop else None)
    hits={a:v['triangles'] for a,v in r['crossings'].items() if v['triangles']}
    p=trial.pose[i-1:i+2,:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
    local=p[:,PARENT].swapaxes(-1,-2)@p
    changes=turn(local[1:,j:j+3],local[:-1,j:j+3])
    stretch=r['edge_ratios']['armR' if j==5 else 'armL']['p99']
    cost=(np.sum((changes/65.)**2)+5*np.sum((np.maximum(0,changes-72)/40.)**2)
          +(offset/30.)**2+2.3*(bend/27.)**2+max(0,bend-34)**2*.32+13*max(0,stretch-1.32))
    return dict(angle=offset,wrist_deg=round(bend,3),turn_max=round(float(changes.max()),3),
                strain=stretch,loss=round(float(cost),4),hits=hits)


def solve(masters,base,checks,out,names):
    for name in names:
        output=out/(name+'.json')
        t0=monotonic()
        q=LockedRig(masters,name)
        mesh=Surface(q)
        motions=load_takes(masters/base/name)
        subjects=json.loads((checks/(name+'.json')).read_text())['clips']
        selected={}
        log={}
        missing=[]
        for k,frames in subjects.items():
            t=motions[k]
            for i,f in enumerate(frames):
                hits=[a for a,s in f['crossings'].items() if s['triangles']]
                if not hits:continue
                if len(hits)!=1 or hits[0] not in ('forearmR_chest','forearmL_chest'):
                    raise ValueError((name,k,i,hits))
                j=5 if 'R' in hits[0] else 9
                records=[]
                ok=[]
                for deg in [0,4,8,12,17,22,28,35,44,54,66,80,96,114,135,155]:
                    for s in ((1,-1) if deg else (1,)):
                        row=evaluate(q,mesh,t,k,i,j,deg*s)
                        if row is None:continue
                        records.append(row)
                        if not row['hits']:ok.append(row)
                    if len(ok)>=5 and deg>=28:break
                label=f'{k}/{i}'
                log[label]=records
                if not ok:
                    missing.append(label)
                    print(name,label,'unresolved',len(records),flush=True)
                    continue
                best=min(ok,key=lambda z:z['loss'])
                selected.setdefault(k,{})[str(i)]={str(j):best['angle']}
                swivel(q,t,k,i,j,best['angle'])
                print(name,label,len(records),best['angle'],best['wrist_deg'],best['turn_max'],flush=True)
        report=dict(actor=name,base=base,controls=selected,trials=log,unresolved=missing,
                    elapsed=round(monotonic()-t0,2))
        out.mkdir(parents=True,exist_ok=True)
        output.write_text(encode(report)+'\n')
        print(name,'seconds',report['elapsed'],flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('base')
    p.add_argument('checks',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('names',nargs='+')
    a=p.parse_args()
    solve(a.masters,a.base,a.checks,a.out,a.names)
