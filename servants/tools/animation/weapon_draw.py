"""Original Vault blocks 74 and 78 as independent, body-only performances.

A one-handed single shot has a distinct counter-turn. The nine-key rifle
draw reaches over the shoulder. Neither changes live projectile scheduling.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path
from time import monotonic

import numpy as np
from arms import attach
from gestures import collect,expose,finish,transport
from melee import loose,distribute_twist,PROFILES,raise_girdle
from rig import rot
from tracks import LockedRig,load_takes,create,save_master,SCHEMA,revision


def score():
    return {
        'huntingRifle/Draw':dict(
            origin='Vault 142 block 78, nine exposed keys. Back sling and stow grip inferred.',
            source=[7,6,5,3,None,2,1,0,None],
            hold={'4':[.414,-.198,1.877,220,5,0]},
            off={'4':[-.36,.229,1.044]},
            torso={'4':[2.,-6.]},
            ms=[93,97,116,112,95,97,90,104,135],
            events={'2':'reach','3':'grasp','5':'clear','8':'support'}),
        'smg10/Snap':dict(
            origin='Vault 142 block 74. One-handed shot. Light on the second exposure. No effect sprite.',
            hold={'1':[.102,.413,1.322,11,3,-2],'2':[.154,.529,1.296,4,1,1],
                  '3':[.18,.674,1.269,0,0,0]},
            off={'1':[-.451,.294,1.047],'2':[-.484,.139,1.008],'3':[-.394,-.239,.935]},
            torso={'1':[-2.,-48.],'2':[-1.,-32.],'3':[1.,-15.]},
            base=[0,1,1,6,0],ms=[77,88,92,99,122],events={'0':'aim','1':'contact','2':'recoil','4':'recover'})
    }


def sample(q,db,k,index,ms,event):
    pose,row=db[k][index]
    out=deepcopy(row)
    out.update(ms=ms,event=event,source_pose=[k,index])
    return pose.copy(),out


def keyframe(q,db,name,k,index,r,j,p):
    q.restore(k,index,*db[k][index])
    q.stored=None
    q.elbow_marks={}
    q.previous_elbow=None
    q.toss=0
    q.tag=name+str(j)
    pitch,yaw=r['torso'][str(j)]
    off=np.array(r['off'][str(j)],float)
    x,y,z,elevation,azimuth,bank=r['hold'][str(j)]
    old_head=q.d[3].copy()
    transport(q,rot(x=pitch,z=yaw*p['chest']))
    q.d[3]=rot(x=pitch*.35,z=yaw*.155)@old_head
    q.prop=None
    q.notes={}
    grip=np.array([x+p['space'],y+np.sign(y)*p['reach'],z])
    raise_girdle(q,5,grip)
    side=q.p[5]+np.array([.63+p['elbow']*.3,-.50,-.57])
    attach(q,name,grip,elevation,azimuth,side=side,bank=bank)
    loose(q,9,off- [p['space'],0.,0.],p)
    finish(q,[5,9])
    return expose(q,r['ms'][j],r['events'].get(str(j)))


def perform(q,db,key,r,profile):
    frames=[]
    for i,ms in enumerate(r['ms']):
        event=r['events'].get(str(i))
        if key=='smg10/Snap':
            j=r['base'][i]
            if str(i) in r['hold']:
                pose=keyframe(q,db,'smg10','smg10/Fire',j,r,i,profile)
            else:pose=sample(q,db,'smg10/Fire',j,ms,event)
        elif key=='huntingRifle/Draw':
            if str(i) in r['hold']:
                pose=keyframe(q,db,'huntingRifle','free/Idle',0,r,i,profile)
            elif i==8:pose=sample(q,db,'huntingRifle/Idle',0,ms,event)
            else:pose=sample(q,db,'huntingRifle/Unequip',r['source'][i],ms,event)
        else:raise ValueError(key)
        frames.append(pose)
    t=collect(frames,r['origin'])
    distribute_twist(q,t)
    if key=='smg10/Snap':
        if not np.array_equal(t.pose[0],t.pose[-1]):raise ValueError('Aim should recover exactly')
    return t


def build(root,stage,name):
    t0=monotonic()
    folder=root/stage/name
    config=root/('edits-'+stage)
    common=create(config/'scores.json',dict(schema=SCHEMA,actions=score()))
    profile=create(config/'profiles'/(name+'.json'),dict(actor=name,schema=SCHEMA,controls=PROFILES[name],overrides={}))
    if common['schema']!=profile['schema'] or profile['actor']!=name:raise ValueError('Incompatible rig')
    source=root/'collection-4'/name
    bank=json.loads((source/'manifest.json').read_text())
    db=load_takes(source)
    used={k:revision(db[k]) for k in ('smg10/Fire','huntingRifle/Unequip','huntingRifle/Idle','free/Idle')}
    if any(v!=bank['entries'][k]['revision'] for k,v in used.items()):raise ValueError('Different base')
    result={}
    q=LockedRig(root,name)
    for k,r in common['actions'].items():
        for field,items in profile['overrides'].get(k,{}).items():
            for j,item in items.items():r[field][j]=item
        result[k]=perform(q,db,k,r,profile['controls'])
        if k in profile.get('socket_fit',{}):
            from grip_arcs import apply
            out=profile['socket_fit'][k]
            if revision(result[k])!=out['parent']:
                raise ValueError('Sling path changed. Re-evaluate this fit on '+name)
            result[k]=apply(q,result[k],k,out['cues'])
        if k in profile.get('swivels',{}):
            from pole_search import replay
            replay(q,result[k],k,profile['swivels'][k])
    folder.mkdir(parents=True,exist_ok=True)
    save_master(q,folder,{},result,dict(profile,inputs=used),result,{},t0)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('actors',nargs='+')
    args=p.parse_args()
    for actor in args.actors:build(args.root,args.stage,actor)
