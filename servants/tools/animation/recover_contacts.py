"""Reopen the historic controller only to recover omitted sockets/hand states.

Use the existing control samples (including R21 and ef71202) as the oracle.
Reject any re-solve that disagrees. No calls to historic mesh constructors.
"""
import argparse
import json
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import combat
import render as driver
import transfer
from project_rig import LockedRig


def capture(masters, previous, name):
    q=LockedRig(masters,name)
    con=masters/'controls'
    out={}
    checks=[]
    if name=='Combat':
        driver.q,driver.b=q,SimpleNamespace(lock=0.)
        driver.poses=dict(np.load(previous/'Combat-keys.npz'))
        driver.poses.update(np.load(con/'Combat-poses.npz'))
        driver.motion=json.loads((previous/'Combat-motion.json').read_text())
        driver.runs=dict(np.load(con/'Combat-run.npz'))
        driver.matched=True
        # ef71202 bypasses the R20 field. Use the body-only pose solver.
        driver.raw=driver.fit=q.v
        fit=np.load(con/'Combat-fit.npz')
    else:
        fit=np.load(con/(name+'-poses.npz'))
    for k,poses in fit.items():
        if k.startswith(('classic/','pistol223/','plasmaPistol/')) or k.endswith('/React'):
            continue
        rows=[]
        for i,pose in enumerate(poses):
            if k=='react' and i==4:
                rows.append(dict(hands=['rest','rest'],points={},contact={}))
                continue
            if name=='Combat':
                combat.evaluate(k,i)
                ref=pose[:20]
            else:
                w,a=k.split('/')
                transfer.apply(q,w,a,i)
                ref=pose
            actual=q.matrices()
            z=actual[0,2,3]-ref[0,2,3]
            shift=np.array([0,0,z])
            actual[:,2,3]-=z
            err=float(np.max(abs(actual-ref)))
            if err>1e-5:
                raise ValueError((name,k,i,'pose',err))
            prop=None
            if q.prop:
                label,pt,T=q.prop
                prop=np.r_[pt-shift,T.ravel()].tolist()
                if name=='Combat':
                    err=max(err,float(np.max(abs(np.r_[pose[20,:3,3],pose[20,:3,:3].ravel()]-prop))))
            if err>1e-5:
                raise ValueError((name,k,i,'prop',err))
            checks.append(err)
            rows.append(dict(hands=[q.shapes[j] for j in (5,9)],prop=prop,
                        points={key:(v-shift).tolist() for key,v in q.landmarks().items()},
                        contact={str(j):(v-shift).tolist() for j,v in q.sockets.items()}))
        out[k]=rows
    if name=='Combat':
        for label in ('pistol','huntingRifle','smg10','spear'):
            idle=label+('/Ready' if label=='spear' else '/Idle')
            data=out[idle][0]
            key=label+'/React'
            rows=out[key]=[]
            for pose in fit[key]:
                prop=pose[20]
                start=fit[idle][0,20]
                target=prop@np.linalg.inv(start)
                notes={k:(target[:3,:3]@v+target[:3,3]).tolist()
                       for k,v in data['points'].items()
                       if k in ('grip','muzzle','tip','butt','support','mount')}
                rows.append(dict(hands=data['hands'],points=notes,
                                 prop=np.r_[prop[:3,3],prop[:3,:3].ravel()].tolist()))
    result=dict(actor=name,checked=len(checks),maximum=max(checks),takes=out)
    print(name,len(out),len(checks),max(checks),flush=True)
    (masters/'accepted'/(name+'-contacts.json')).write_text(json.dumps(result)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('masters',type=Path)
    parser.add_argument('previous',type=Path)
    parser.add_argument('actors',nargs='+')
    args=parser.parse_args()
    for actor in args.actors:
        capture(args.masters,args.previous,actor)
