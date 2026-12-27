"""Registered classic aimed-shot controls, in metres and degrees.

The source strip has five exposures. Frames 0 and 4 share the game's high
aim pose. The three intervening keys are rebuilt about the planted stance.
The frame clock belongs to the existing shot, including the flash at .355.
"""
import argparse
from pathlib import Path
import json
from copy import deepcopy
import numpy as np
from arms import attach
import hands
from gestures import expose,collect,finish
from kinetics import angle
from melee import loose,PROFILES
from props import equipment
from rig import rot
from surface import Surface
from tracks import LockedRig,load_takes,revision,write_takes,encode

CLIP='pistol/Fire'
# The printed originals 64, 66 and 65 show raise, shot and lower.
# These three middle shots carry the discharge, kick and return.
SHOT=[
 dict(chest=[4,-2,-12],neck=[1,0,-3],head=[1,0,2],shoulder=17,
      grip=[.163,.439,1.391],pitch=3,yaw=1,left=[-.142,.309,1.292],lift=15),
 dict(chest=[8,-1,-4],neck=[4,0,0],head=[6,0,4],shoulder=15,
      grip=[.191,.325,1.553],pitch=44,yaw=1,left=[-.256,.036,.943],lift=2),
 dict(chest=[1,-1,14],neck=[0,0,5],head=[4,0,6],shoulder=8,
      grip=[.173,.508,1.302],pitch=7,yaw=2,left=[-.321,-.274,.925],lift=-2)]
# F04 high starts at 0, 105, 215, 355, 440, 540, 685, 805, 910.
# Split the old high plateau to expose the second aim before lowering.
CLOCK=dict(ms=[62,85,100,80,65],source='existing high shot and authored interior holds',
    events={'0':'aim','1':'discharge','2':'recoil','3':'recover','4':'aim'},
    original=[142,66],sheet=87,reference_ms=None)


def expose_shot(q,aim,i,cue):
    q.restore('pistol/High',3,*aim)
    q.stored=None
    q.tag=CLIP+str(i)
    q.notes={}
    q.prop=None
    q.toss=False
    q.d[1]=rot(*cue['chest'])
    q.d[2]=rot(*cue['neck'])
    q.d[3]=rot(*cue['head'])
    q.d[4]=rot(z=cue['shoulder']) @ q.d[1]
    q.d[8]=rot(z=-cue['lift']) @ q.d[1]
    for j,k in [(1,2),(2,3),(1,4),(4,5),(1,8),(8,9)]:q.chain(j,k)
    q.previous_elbow=None
    q.elbow_marks={}
    profile=PROFILES[q.name]
    hand=np.array(cue['left'])-np.array([profile['space'],0,0])
    loose(q,9,hand,profile,'open' if i==1 else 'rest')
    goal=np.array(cue['grip'])+np.array([profile['space']*.68,0,0])
    attach(q,'pistol',goal,cue['pitch'],cue['yaw'],side=q.p[5]+[.32,-.48,-.86])
    finish(q,[5,9])
    return expose(q,CLOCK['ms'][i],CLOCK['events'][str(i)])


def make(q,tracks,cues):
    aim=tracks['pistol/High'][3]
    samples=[]
    for i in range(5):
        if i in (0,4):
            p,r=deepcopy(aim)
            r.update(ms=CLOCK['ms'][i],event='aim')
            samples.append((p,r))
        else:samples.append(expose_shot(q,aim,i,cues[i-1]))
    t=collect(samples,'Classic pistol 142/66 + registered high aim')
    keep=[0,*range(12,20)]
    # Rest matrices are rounded. Bring the unedited chains across verbatim.
    t.pose[:,keep]=aim[0][keep]
    assert np.array_equal(t.pose[:,keep],np.repeat(t.pose[:1,keep],5,axis=0))
    return t


def inspect(q,t):
    mesh=Surface(q)
    samples=[]
    for i in range(len(t)):
        q.restore(CLIP,i,*t[i])
        v,f,_=equipment(q)
        read=mesh.snapshot(v[f])
        p=q.p
        hand=p[7]+q.frames[5] @ hands.spec(q.name,1,q.shapes[5])[1]
        err=float(np.linalg.norm(q.notes['grip']-hand))
        if err>.01:raise ValueError((q.name,i,'loose grip',err))
        samples.append(dict(grip_mm=round(err*1000,3),
            wrist_deg=round(float(angle(-q.d[7,:,2],p[7]-p[6])),2),
            muzzle=q.notes['muzzle'].tolist(),elbow=p[6].tolist(),
            crossings={k:r['triangles'] for k,r in read['crossings'].items() if r['triangles']},
            strain={k:r['p99'] for k,r in read['edge_ratios'].items() if k.startswith('arm')}))
    return samples


def build(root,folder,dest,name,cues):
    q=LockedRig(root,name)
    tracks=load_takes(folder/name)
    aim=tracks['pistol/High']
    t=make(q,tracks,cues)
    data=inspect(q,t)
    out=dest/name
    if out.exists():raise FileExistsError(out)
    write_takes(out,{CLIP:t})
    info=dict(mode='classic aimed sidearm',revision=revision(t),clock=CLOCK,
              source=revision(aim),cues=cues,actor=name,profile=PROFILES[name],samples=data)
    (out/'manifest.json').write_text(encode(dict(entries={CLIP:info}))+'\n')
    print(name,'grip mm, wrist and crossings',[(v['grip_mm'],v['wrist_deg'],v['crossings']) for v in data],flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('masters','folder','dest'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--controls',type=Path)
    args=p.parse_args()
    controls=json.loads(args.controls.read_text()) if args.controls else {}
    for actor in args.actors:
        cues=deepcopy(controls.get('common',SHOT))
        for k,r in controls.get(actor,{}).items():cues[int(k)-1].update(r)
        build(args.masters,args.folder,args.dest,actor,cues)
