"""Original 51, 55 and 80. Registered two-arm targets in physical space.

The ground pivot, camera and six discrete directions stay fixed. This file
contains one shared score. Local overrides can replace individual keys.
"""
from pathlib import Path
from copy import deepcopy
import argparse
import json
import numpy as np
from arms import attach,back,length
from defence import footwork,evade
from gestures import expose,collect,finish
from melee import PROFILES,distribute_twist,raise_girdle,shaft,loose,retract
from rig import rot
from tracks import LockedRig,load_takes,write_takes,revision,encode

# Hand socket, shaft elevation and azimuth. The shaft sweeps down and
# across the body. Upright at both ends, using the actor's actual ready pose.
SCORES={
 'spear/Idle':[
   None,[.404,-.112,1.02,76,-8],[.407,-.036,1.022,65,-13],
   [.411,.059,1.044,57,-21],[.418,.114,1.058,52,-26],
   [.418,.119,1.063,52,-26],[.418,.122,1.064,52,-26],
   [.418,.122,1.064,52,-26],[.418,.122,1.064,52,-26],
   [.418,.115,1.06,53,-25],[.405,.039,1.038,63,-17],
   [.401,-.091,1.014,79,-6]],
 'spear/Dodge':[
   [.438,-.119,1.169,32,10],[.395,.069,1.145,-2,36],
   [.381,.084,1.139,-3,40],[.379,.086,1.141,-3,40],
   [.374,.133,1.134,15,29],[.418,.029,1.158,24,16],
   [.441,-.083,1.196,39,5],[.443,-.115,1.177,51,-6],
   [.429,-.156,1.105,69,-10],[.412,-.178,1.061,82,-3],None],
 'huntingRifle/Dodge':[
   None,[.259,.263,1.154,30,39],
   [.224,.269,1.196,48,31],[.238,.261,1.224,49,33],
   [.248,.248,1.178,38,39],None,None,None]}
BLOCK={'spear/Idle':51,'spear/Dodge':55,'huntingRifle/Dodge':80}
STEP={'spear/Dodge':[.214,.327,.418,.421,.354,.202,.135,.071,.035,.006,0.],
      'huntingRifle/Dodge':[.01,.111,.247,.23,.182,.083,.022,0.]}


def spear(q,hand,F,profile,last,armed):
    u=F[:,1]
    hold=[(5,0.)]
    if armed:hold.append((9,.402))
    for j,v in hold:raise_girdle(q,j,hand+v*u)
    # Project a single rigid shaft into the two reach envelopes. The
    # support hand stays at a fixed station during the block.
    for _ in range(2 if armed else 1):
        solutions=[]
        for j,v in hold:
            other=hand+hold[int(j==5)][1]*u if armed else None
            limits=(-back['spear']+.082-v,length['spear']+.082-v,other)
            spec=dict(profile,bounds=limits)
            solutions.append(shaft(q,j,hand+v*u,F,spec,last,False,True))
        for _ in range(6):
            for (j,v),t in zip(hold,solutions,strict=True):
                hand+=retract(q,j,hand+v*u-t.offset,.005)
    for (j,v),t in zip(hold,solutions,strict=True):
        grip=q.grasp(j,hand+v*u,t.frame,t.shape,t.pole)
        if np.linalg.norm(grip-hand-v*u)>.001:raise ValueError('Unreachable spear grip')
        if j==5:
            q.notes.update(grip=grip)
        else:
            q.notes.update(mount=hand+v*u,support=grip)
    pivot=hand+.082*u
    q.prop=('spear',pivot,F)
    q.notes.update(tip=pivot+length['spear']*u,butt=pivot-back['spear']*u)


def planted_step(q,ready,key,score,i):
    body=list(score['body'][i])
    if key=='spear/Dodge':
        body[4]=[-4,-12,-18,-18,-9,-4,0,1,0,0,0][i]
    footwork(q,ready,body)
    base=ready[14,:3,3].copy()
    advance=STEP[key][i]
    yaw=body[-1]
    base+=[-.22*advance,advance,yaw]
    axis=ready[14,:3,:3] @ q.zero[14,:3,:3].T
    q.limb(12,base,q.p[12]+[.17,.87,.12],rot(-yaw*85,0,yaw*75) @ axis)
    q.elbow_marks={}
    q.previous_elbow=None


def author(q,tracks,key,cues,profile):
    ref=tracks[key]
    if len(ref)!=len(cues):raise ValueError('Original exposure count')
    w=key.split('/')[0]
    idle=key=='spear/Idle'
    ready=tracks[w+('/Ready' if w=='spear' else '/Idle')][0][0]
    score=None if idle else evade()[key]
    out=[]
    last=None
    for i,cue in enumerate(cues):
        mat,row=ref[i]
        if cue is None:
            out.append((mat.copy(),deepcopy(row)))
            continue
        q.restore(key,i,mat,row)
        q.tag=key+str(i)
        q.stored=None
        if not idle:
            planted_step(q,ready,key,score,i)
        else:
            q.notes={}
            q.prop=None
        q.previous_elbow=last
        q.elbow_marks={}
        x,y,z,a,b=cue
        hand=np.array([x+profile['space'],y+profile['reach'],z])
        if w=='spear':
            support=not idle and i in (1,2,3)
            spear(q,hand,rot(a,0,b),profile,last,support)
            if not idle and not support:
                hand=np.array(score['off'][i])+[-profile['space'],0,0]
                if i in (0,4,5):hand[0]-=.103
                loose(q,9,hand,profile,'open')
        else:
            attach(q,w,hand,a,b,off=True,fore=.359)
        if idle:finish(q,[5])
        else:q.settle()
        sample=expose(q,row['ms'],row.get('event'),ground=not idle)
        if idle:
            # Preserve the existing left-hand brow reach and head space.
            keep=[0,1,2,3,*range(8,20)]
            sample[0][keep]=mat[keep]
        out.append(sample)
        last={j:q.d[j].copy() for j in (7,11)}
        last.update({j:q.p[j].copy() for j in (6,10)})
    t=collect(out,'Classic '+key+' original 142/'+str(BLOCK[key]))
    if not idle:
        distribute_twist(q,t)
        # The low carry keys already have actor-specific stock clearance.
        # Keep the exact released grips when the overhead hold ends.
        for i,cue in enumerate(cues):
            if cue is None:
                t.pose[i]=ref.pose[i]
                t.meta[i]=deepcopy(ref.meta[i])
    return t


def build(root,source,out,actor,keys,controls):
    tracks=load_takes(source/actor)
    source_meta=json.loads((source/actor/'manifest.json').read_text())
    q=LockedRig(root,actor)
    profile=dict(PROFILES[actor])
    result={};index={}
    for key in keys:
        cues=deepcopy(controls.get('common',{}).get(key,SCORES[key]))
        for k,value in controls.get(actor,{}).get(key,{}).items():
            cues[int(k)]=value
        t=author(q,tracks,key,cues,profile)
        entry=source_meta['entries'][key]
        index[key]=dict(mode='classic long arm',revision=revision(t),source=revision(tracks[key]),
                        cues=cues,clock=entry['clock'],original=[142,BLOCK[key]])
        result[key]=t
    dest=out/actor
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,result)
    (dest/'manifest.json').write_text(encode(dict(actor=actor,profile=profile,entries=index))+'\n')
    print(actor,list(index),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','source','out'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--keys',nargs='+',choices=SCORES,default=list(SCORES))
    p.add_argument('--controls',type=Path)
    args=p.parse_args()
    controls=json.loads(args.controls.read_text()) if args.controls else {}
    for a in args.actors:build(args.root,args.source,args.out,a,args.keys,controls)
