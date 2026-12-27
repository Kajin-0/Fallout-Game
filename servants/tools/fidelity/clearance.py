"""Choose a close, collision-free socket for an actor's long-arm pose.

Pin the supplied order, beat and body path. Export controls rather than
overwriting the shared score. A miss leaves the clip out of the live view.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import numpy as np
from kinetics import angle
from longarms import SCORES,author,PROFILES
from tracks import LockedRig,load_takes
from surface import Surface
from props import equipment
from control_audit import contacts


def fit(q,mesh,bank,name,key,indices):
    if key not in ('spear/Dodge','huntingRifle/Dodge'):
        raise ValueError('Unknown pose')
    controls=deepcopy(SCORES[key])
    profile=PROFILES[name]
    out={};logs=[]
    spear=key.startswith('spear/')
    offsets=[(.04,0,0,0,0),(.02,.05,0,0,0),(.056,.065,.02,0,0),
             (.007,.084,0,2,0),(.03,.018,.07,4,0)] if spear else [
             (0,0,0,0,-7),(0,0,0,0,8),(-.03,0,0,0,-5),(.017,0,0,6,-6),
             (-.022,-.03,.023,8,-6),(-.04,.015,0,-4,-7),
             (.01,.025,.05,0,5),(-.031,.007,.045,4,4),
             (-.03,.012,.02,2,-14),(-.045,.01,.045,-7,-10),
             (-.05,-.02,.01,10,-13),(0,.03,.04,9,8)]
    for i in indices:
        mark=controls[i]
        best=None
        for offset in offsets:
            cue=(np.asarray(mark)+offset).round(5).tolist()
            controls[i]=cue
            take=author(q,bank,key,controls,profile)
            q.restore(key,i,*take[i])
            v,f,_=equipment(q)
            pairs=mesh.snapshot(v[f])['crossings']
            count=sum(j['triangles'] for j in pairs.values())
            err=max(contacts(q,take.meta[i]).values(),default=0)
            bend=float(angle(-q.d[7,:,2],q.p[7]-q.p[6]))
            logs.append(dict(i=i,cue=cue,contacts=count,bend=bend,miss=err))
            if count or err>10 or bend>46:continue
            score=np.linalg.norm(np.array(offset)*[10,10,10,.045,.045])+max(0,bend-29)*.04
            if best is None or score<best[0]:best=(score,cue)
            if score<.42:break
        controls[i]=best[1] if best else mark
        out[i]=best[1] if best else 'withhold'
        print(name,key,i,out[i],flush=True)
    return out,logs


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','source','out'):p.add_argument(k,type=Path)
    p.add_argument('--fit',nargs=3,action='append',required=True,metavar=('ACTOR','ACTION','KEYS'))
    args=p.parse_args()
    controls={};trials={}
    for name,key,ids in args.fit:
        q=LockedRig(args.root,name)
        db=load_takes(args.source/name)
        cues,log=fit(q,Surface(q),db,name,key,[int(i) for i in ids.split(',')])
        trials.setdefault(name,{})[key]=log
        if 'withhold' not in cues.values():controls.setdefault(name,{})[key]=cues
    if args.out.exists():raise FileExistsError(args.out)
    args.out.mkdir(parents=True)
    for kind,data in [('controls',controls),('trials',trials)]:
        (args.out/(kind+'.json')).write_text(json.dumps(data,indent=1)+'\n')
