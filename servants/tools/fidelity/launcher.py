"""The original shoulder carry, equip, support reach and shot.

One key per original column in blocks 103–110. Time within an F04 event
is inferred. Cues are poses inside a fixed registration, never changes to
world facing. The launcher does not own projectile, ammo or damage logic.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from arms import hold
from defence import footwork
from gestures import expose,collect,finish,transport
from launcher_prop import BACK,FRONT
from melee import PROFILES,loose,distribute_twist
from rig import rot
from tracks import LockedRig,load_takes,write_takes,revision,encode

WEAPON='rocketLauncher'
ORDER=['Idle','Walk','Equip','Unequip','Dodge','Raise','Lower','Launch']
# Right shoulder shelf lateral and vertical separation from the neck pivot.
SHELF={'Vault':(.226,.207),'Combat':(.257,.248),'Metal':(.273,.253),
       'Leather':(.239,.222),'Jacket':(.236,.214)}
CRADLE=np.array([[0,1,0],[0,0,1],[1,0,0]])
# Pitch, torso load, left wrist (True denotes constrained to lower rail).
READY=(-13,0,None)
AIM=(0,1,True)
RAISE=[READY,(-9,.23,(-.321,.165,.987)),(-6,.48,(-.256,.399,1.216)),
       (-2,.85,(-.055,.415,1.479)),AIM]
LOWER=[AIM,(-1,.82,(-.07,.437,1.467)),(-4,.66,(-.162,.436,1.325)),
       (-8,.42,(-.27,.318,1.133)),(-12,.18,(-.342,.129,.966)),READY]
LAUNCH=[AIM,(0,1,True),(1,1,True),(1,1,True),(0,1,True),AIM,AIM]
LOOK=[READY,(-17,.09,(-.258,.20,1.044)),(-28,.22,(-.138,.40,1.216)),
      (-33,.37,True),(-35,.45,True),(-35,.45,True),(-33,.40,True),
      (-26,.23,(-.13,.404,1.226)),(-17,.11,(-.258,.223,1.066)),READY]
DRAW=[None,(.314,.241,1.117),(.283,.368,1.342),(.277,.266,1.623),(.322,.11,1.89),
      (73,.079,-.294,.006),(60,.077,-.197,.028),(39,.057,-.124,.049),
      (19,.024,-.057,.038),(3,.012,-.015,.012),(-13,0,0,0)]
EVADE=[(-12,0,None),(-8,.17,(-.192,.254,1.143)),(-2,.4,(-.125,.317,1.266)),
       (-1,.43,(-.172,.284,1.211)),(-4,.39,(-.204,.28,1.178)),
       (-9,.28,(-.231,.231,1.071)),(-12,.09,(-.321,.104,.948)),READY]
SCORES={'Idle':LOOK,'Walk':[(a,0,None) for a in (-10,-8,-7,-9,-11,-9,-8,-10)],
        'Equip':DRAW,'Unequip':DRAW[::-1],'Dodge':EVADE,
        'Raise':RAISE,'Lower':LOWER,'Launch':LAUNCH}
EVENTS={'Launch':{1:'discharge',2:'trail',3:'embers',4:'smoke',5:'clear'},
        'Raise':{4:'seated'},'Lower':{5:'ready'},
        'Equip':{5:'visible'},'Unequip':{6:'hidden'},'Dodge':{3:'evade'}}


def brace(q,center,axis,support,profile):
    target=center+axis @ np.array([.074,.223,.018])
    pole=q.p[5]+np.array([.72,.28,-1])
    grip=hold(q,5,target,axis @ rot(90),'over',pole)
    q.prop=(WEAPON,center,axis)
    q.notes.update(grip=target,butt=center+BACK*axis[:,1],muzzle=center+FRONT*axis[:,1])
    if np.linalg.norm(grip-target)>.009:raise ValueError(('carry',q.tag,grip-target))
    if support is True:
        q.d[8]=rot(z=-26) @ q.d[8]
        q.chain(8,9)
        base=center+axis @ np.array([-.045,.358,-.07])
        paw=hold(q,9,base,axis @ CRADLE,'under',q.p[9]+[-.29,.61,-1])
        q.notes.update(mount=base,support=paw)
        if np.linalg.norm(paw-base)>.009:raise ValueError(('rest',q.tag,paw-base))
    elif support is not None:
        q.elbow_marks[9]=(np.array([-.62,.08,-.81]),1)
        loose(q,9,np.array(support),profile,'open')


def author(q,tracks,name,shelf):
    profile=PROFILES[q.name]
    samples=[]
    ms={'Idle':115,'Walk':82,'Dodge':62.5}.get(name,48)
    for i,cue in enumerate(SCORES[name]):
        walk=name=='Walk'
        k,j=('pistol/Walk',i) if walk else ('free/Idle',0)
        mat,row=tracks[k][j]
        q.restore(k,j,mat,row)
        q.tag=name+str(i)
        q.stored=None
        q.prop=None
        q.notes={}
        q.toss=0
        q.stock=None
        q.previous_elbow=None
        q.elbow_marks={}
        x,z=shelf
        y=.004
        wrist=None
        active=[5]
        planted=False
        if name=='Walk' and q.name=='Jacket' and i==3:
            active.append(9)
            loose(q,9,q.p[11]+[-.037,0,0],profile)
        if name in ('Equip','Unequip'):
            f=i if name=='Equip' else 10-i
            if f==0:
                samples.append(expose(q,ms))
                continue
            lean=[0,1,3,6,9,12,12,9,6,3,0][f]
            transport(q,rot(lean*.23,lean*.81,lean*.65))
            if f<5:
                loose(q,5,np.array(cue),profile,'open')
                pitch=None
            else:
                pitch,dx,dy,dz=cue
                x+=dx
                z+=dz
                y+=dy
            if 2<=f<=9:
                loose(q,9,np.array([-.31-.018*lean,-.089-.013*lean,.913+.012*lean]),profile,'open')
                active.append(9)
        else:
            pitch,load,wrist=cue
            if name=='Dodge' and i in range(1,7):
                r=[0,.47,.97,1.,.79,.43,.18,0][i]
                # The right knee sinks behind the front foot. Spread the
                # stance before the lowest exposure, then return to ready.
                planted=True
                footwork(q,mat,[-.035*r,-.123*r,.174*r,6*r,-13*r,2*r,0.])
                for leg,dx,dy,raise_by,angle in [(12,.085,-.434,.063,-22),(16,-.019,.218,0,0)]:
                    q.limb(leg,mat[leg+2,:3,3]+[dx*r,dy*r,raise_by*r],q.p[leg]+[.12,.85,.09],
                           rot(r*angle) @ mat[leg+2,:3,:3] @ q.zero[leg+2,:3,:3].T)
                wrist=(wrist[0]-.018*r,wrist[1],wrist[2]-.035*r)
            elif load and name!='Idle':
                # Original 108, front boot moves into the supported stance.
                planted=True
                footwork(q,mat,[0,-.025*load,.062*load,-3*load,-14*load,0,0])
                for leg,dy in [(12,-.11),(16,.201)]:
                    q.limb(leg,mat[leg+2,:3,3]+[0,dy*load,0],q.p[leg]+[.08,.85,.09],
                           mat[leg+2,:3,:3] @ q.zero[leg+2,:3,:3].T)
            elif load:
                transport(q,rot(-7*load,0,-34*load))
                # The far hand reaches across to inspect the lower tube.
                y+=.22*load
            if wrist is not None:active.append(9)
        if pitch is not None:
            center=q.p[2]+np.array([x,y,z])
            brace(q,center,rot(pitch),wrist,profile)
        if planted:q.settle()
        else:finish(q,active)
        samples.append(expose(q,ms,EVENTS.get(name,{}).get(i),ground=planted))
    t=collect(samples,'Classic shoulder '+name+' original 142/'+str(103+ORDER.index(name)))
    distribute_twist(q,t,(5,6) if name=='Walk' else (5,6,9,10))
    return t


def build(root,source,out,actor,keys,controls):
    tracks=load_takes(source/actor)
    q=LockedRig(root,actor)
    shelf=controls.get(actor,SHELF[actor])
    result={}
    index={}
    for name in keys:
        t=author(q,tracks,name,shelf)
        key=WEAPON+'/'+name
        index[key]=dict(mode='classic shoulder',revision=revision(t),
                clock=dict(ms=[r['ms'] for r in t.meta],events={str(i):r['event']
                     for i,r in enumerate(t.meta) if r.get('event')}),original=[142,103+ORDER.index(name)])
        result[key]=t
    dest=out/actor
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,result)
    (dest/'manifest.json').write_text(encode(dict(actor=actor,shelf=shelf,entries=index))+'\n')
    print(actor,list(index),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','source','out'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=SHELF)
    p.add_argument('--keys',nargs='+',choices=ORDER,default=ORDER)
    p.add_argument('--controls',type=Path)
    args=p.parse_args()
    overrides=json.loads(args.controls.read_text()) if args.controls else {}
    for a in args.actors:build(args.root,args.source,args.out,a,args.keys,overrides)
