"""Choose a sling clearance point between existing high and low grips.

Remap only the shoulder-crossing key in the inferred middle of block 78.
Hold the wrist and the prop together. All near-surface decisions use the
registered garment, without changing head motion, weights or face data.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path

import numpy as np
from scipy.stats import qmc

from weapon_draw import keyframe,perform
from kinetics import angle,turn,PARENT
from tracks import LockedRig,load_takes,revision,encode
from props import equipment
from surface import Surface

K='huntingRifle/Draw'


def rank(q,db,r,controls,t):
    # Fit only inside a small arc around the observed over-shoulder lift.
    # Use the actor's neighbors to prevent changing the swing direction.
    adjacent=[t.meta[j]['points'] for j in (3,5)]
    grips=np.array([v['grip'] for v in adjacent])
    bank=np.array([t.meta[j]['prop'][3:] for j in (3,5)]).reshape(-1,3,3)
    target=grips.mean(0)+np.array([.028,-.012,.104])
    old=t.pose[[3,5],:,:3,:3]@np.linalg.inv(q.zero[:,:3,:3])
    rest=old[:,PARENT].swapaxes(-1,-2)@old
    # A fixed-order Halton set avoids following local minima in the
    # discontinuous finger and stock constraints.
    offsets=qmc.Halton(d=6,scramble=False).random(115)[1:]*2-1
    probes=np.vstack([[.41,-.15,1.925,218,8,0],[.399,-.116,1.909,212,7,-6],
                 [.404,-.124,1.911,218,3,0]+offsets*[.069,.11,.077,18,22,20]])
    for cue in probes:
        r['hold']['4']=cue.tolist()
        m,h=keyframe(q,db,'huntingRifle','free/Idle',0,r,4,controls)
        q.restore(K,4,m,h)
        tip=q.notes['grip']
        rel=q.d[PARENT].swapaxes(-1,-2)@q.d
        angles=turn(rel[5:8],rest[:,5:8])
        bend=float(angle(-q.d[7,:,2],q.p[7]-q.p[6]))
        rotation=turn(q.prop[2],bank)
        swing=np.linalg.norm(grips-tip,axis=1)
        residual=float(np.linalg.norm(target-tip))
        loss=((bend/27)**2+np.sum((angles/72)**2)*.6+np.sum(np.maximum(angles-76,0)**2)/220.
              +(residual/.088)**2+np.sum(((rotation-44)/38)**2)*.36+np.sum((swing/.24)**2)*.54
              +max(0,bend-39)**2/37.+(cue[5]/21)**2*.30)
        yield dict(cue=cue.tolist(),cost=float(loss),bend=bend,turn=float(angles.max()),
                   reach=swing.tolist(),path=rotation.tolist(),point=tip.tolist())


def solve(root,base,dest,actor,result):
    p=root/('edits-'+base)
    score=json.loads((p/'scores.json').read_text())['actions'][K]
    inputs=json.loads((p/'profiles'/(actor+'.json')).read_text())
    q=LockedRig(root,actor)
    db=load_takes(root/'collection-4'/actor)
    staged=load_takes(root/base/actor)[K]
    mesh=Surface(q)
    variants=sorted(rank(q,db,deepcopy(score),inputs['controls'],staged),key=lambda v:v['cost'])
    best=None
    for v in variants:
        score['hold']['4']=v['cue']
        m,r=keyframe(q,db,'huntingRifle','free/Idle',0,score,4,inputs['controls'])
        q.restore(K,4,m,r)
        prop=equipment(q)
        shot=mesh.snapshot(prop[0][prop[1]])
        hits={k:item['triangles'] for k,item in shot['crossings'].items() if item['triangles']}
        v['crossings']=hits
        if not hits and v['bend']<=44 and v['turn']<=86:
            best=v
            break
    result.mkdir(parents=True,exist_ok=True)
    (result/(actor+'.json')).write_text(encode(dict(best=best,trial=variants))+'\n')
    if best is None:raise ValueError('No viable shoulder arc for '+actor)
    inputs['overrides'][K]=dict(hold={'4':best['cue']})
    score['hold']['4']=best['cue']
    take=perform(q,db,K,score,inputs['controls'])
    # The former socket solve on this crossing key is now invalid. Other
    # fixed endpoints are restored only where the grip is still identical.
    info=inputs['socket_fit'][K]
    for i,cue in enumerate(info['cues']):
        if i==4:info['cues'][i]=None
        elif cue:
            if (take.meta[i]['prop']!=staged.meta[i]['prop'] or
                    take.meta[i]['points']['grip']!=staged.meta[i]['points']['grip']):
                raise ValueError('Changed endpoint')
    info['parent']=revision(take)
    out=root/('edits-'+dest)/'profiles'
    out.mkdir(parents=True,exist_ok=True)
    with (out/(actor+'.json')).open('x') as target:json.dump(inputs,target,indent=1)
    print(actor,'tested',len(variants),'contacts',sum('crossings' in r for r in variants),
          'bend',round(best['bend'],1),'turn',round(best['turn'],1),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('base')
    p.add_argument('dest')
    p.add_argument('result',type=Path)
    p.add_argument('actors',nargs='+')
    a=p.parse_args()
    for actor in a.actors:solve(a.root,a.base,a.dest,actor,a.result)
