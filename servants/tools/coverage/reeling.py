"""Recover on a planted powered boot and retain both hands on the weapon.

The first two hit positions on each side are exact heavy-v5. The short
legacy table repeats one of those controls for three of the six exposures.
Author return controls in the independent powered space. The families
use the actor's own existing carry, including the stock's off-hand grip.
An equipped hit is an inferred combination, as in the A02 fitted cast.
"""
import argparse
from copy import deepcopy
from pathlib import Path

import numpy as np
from tracks import LockedRig,load_takes,revision,write_takes,encode
from gestures import expose,collect
from incoming import act
from control_audit import contacts
from power_free import stance
from long_response import controls

BASE='18ec3087160c950d0a22a64832916b9eed91cfdf823f4e56b9a11b1516eac11a'
CLOCK=1000/15
SUITS=('Vault','Combat','Metal','Leather','Jacket')
FAMILIES=('heavy','minigun','rocketLauncher','knife','huntingRifle','pistol','smg10','spear')
# Advance, sink, pitch, turn, bank, head pitch and wrist sockets.
RELEASE={
 'Hit1':[
    (-.056,.078,-16,22,13,-4,(.351,.409,1.431),(-.521,.142,1.236)),
    (-.027,.049,-8,16,9,-2,(.407,.326,1.334),(-.474,.157,1.12)),
    (-.009,.024,-3,6,3,-1,(.402,.081,1.125),(-.417,.024,1.107))],
 'Hit2':[
    (.047,.071,28,-13,-9,-8,(.428,.068,1.047),(-.357,.172,.934)),
    (.026,.044,15,-9,-5,-5,(.441,.093,1.015),(-.39,.07,.973)),
    (.012,.018,6,-3,-2,-2,(.413,.049,1.015),(-.404,.032,1.002))]}


def empty(q,bank,name):
    key='free/'+name
    offset=0 if name=='Hit1' else 2
    source=bank['free/Hit1']
    assert revision(source)==BASE
    samples=[]
    for i in range(6):
        if i<2 or i==5:
            take,j=(source,i+offset) if i<2 else (bank['free/Idle'],0)
            m,row=deepcopy(take[j])
            q.restore(key,i,m,row)
            row.update(points={k:p.tolist() for k,p in q.landmarks().items()},
                       elevation=22.5,ms=CLOCK,event='contact' if i==0 else None)
            samples.append((m,row))
        else:
            stance(q,bank['free/Idle'][0][0],name,i,RELEASE[name][i-2])
            samples.append(expose(q,CLOCK,ground=True))
    t=collect(samples,'143 powered analogue '+name)
    assert np.array_equal(t.pose[:2],source.pose[offset:offset+2])
    return t


def adjustments(family,slot):
    if family=='spear':
        return dict(left=10,right=(11,16,35,25,12,13,17,24,15,9)[slot],
                    shaft=(0,2,5,3,1,5,11,13,7,2)[slot])
    if family in ('heavy','minigun','huntingRifle'):
        return dict(lift=[0,0,0,0,0,8,16,15,10,4][slot])
    if family=='rocketLauncher':return dict(left=9)
    return dict(left=9,right=[6,11,12,10,6,6,12,13,8,5][slot])


def make(root,work,earlier,output,name):
    powered=name=='T51b'
    q=LockedRig(root,name)
    result={};entries={}
    if powered:
        actor=load_takes(root/'heavy-v5'/name)
        actor.update(load_takes(work/'plate00'/name))
        actor.update(load_takes(work/'edge01'/name))
        for j,move in enumerate(('Hit1','Hit2')):
            key='free/'+move
            t=empty(q,actor,move)
            result[key]=t
            entries[key]=dict(mode='native',original=[143,6+j],revision=revision(t),
                source=BASE,score=RELEASE[move],clock=dict(ms=[CLOCK]*6,events={'0':'contact'},reference_ms=None))
        body=result
    else:
        actor=load_takes(work/'rotor01'/name)
        source=root/'collection-5' if name=='Vault' else earlier/'empty77'
        body=load_takes(source/name)
    for family in FAMILIES if powered else ('minigun',):
        slot=dict(knife='Thrust',spear='Ready').get(family,'Idle')
        resting=actor[family+'/'+slot]
        origin=resting[0]
        key=family+('/React' if name=='Vault' else '/Reel')
        samples=[];settings=[];errors=[];evidence=[]
        for move in ('Hit1','Hit2'):
            src=body['free/'+move]
            evidence.append(revision(src))
            for i in range(5):
                j=len(settings)
                options=adjustments(family,j) if powered else controls(name,'heavy',j)
                transform,info=act(q,key,origin,src[i],j,adjustment=options)
                assert np.array_equal(transform[:4],src.pose[i,:4])
                assert np.array_equal(transform[12:],src.pose[i,12:])
                if family=="spear" and info["points"]["butt"][2]<.015:raise ValueError(("Shaft below floor",j))
                info.update(event='contact' if i==0 else None,ms=CLOCK)
                samples.append((transform,info))
                settings.append(options)
                errors.append(contacts(q,info))
            if name=='Vault':
                neutral=deepcopy(origin)
                neutral[1].update(ms=CLOCK,event=None)
                samples.append(neutral)
        t=collect(samples,'Paired '+name+' equipped hits')
        n=len(t)//2
        result[key]=t
        entries[key]=dict(mode='retained grip',original=[143 if powered else 142,6],
             paired=[6,7],revision=revision(t),controls=settings,body=evidence,
             clock=dict(ms=[CLOCK]*len(t),events={'0':'front',str(n):'rear'},reference_ms=None),
             weapon=revision(resting),contact_mm=errors)
        print(name,key,len(t),max(max(e.values(),default=0) for e in errors),flush=True)
    dest=output/name
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,result)
    (dest/'manifest.json').write_text(encode(dict(actor=name,entries=entries))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for arg in ('root','work','prior','output'):p.add_argument(arg,type=Path)
    p.add_argument('actors',choices=('T51b',*SUITS),nargs='+')
    a=p.parse_args()
    for who in a.actors:make(a.root,a.work,a.prior,a.output,who)
