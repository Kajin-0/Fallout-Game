"""Acting for the held rotary class. Original 142 blocks 95 through 102.

Metres and degrees in the project standing bind. No new weapon mode,
timing hooks or projectile. All cell durations are presentation samples
inside the existing inventory, walking, contact and recovery intervals.
"""
from pathlib import Path
import argparse,json
import numpy as np
from arms import hold
from gestures import expose,collect,finish,transport
from defence import footwork
from melee import PROFILES,loose,raise_girdle,distribute_twist
from rotary_prop import SUPPORT,LENGTH,REAR,AXIS
from rig import rot
from tracks import LockedRig,load_takes,write_takes,revision,encode,file_hash

ROOM={'Vault':(0.,0.),'Jacket':(.016,.019),'Combat':(.033,.024),
      'Leather':(.019,.029),'Metal':(.042,.03)}
BLOCKS={'Idle':95,'Walk':96,'Equip':97,'Unequip':98,'Dodge':99,'Raise':100,'Lower':101,'Burst':102}
# Grip, elevation, azimuth, knee load. The held cluster stays well below
# the hands. Both hands are coupled before the first settled carry key.
READY=(.202,.237,1.051,0,3,0)
AIM=(.218,.171,1.018,12,1,1)
MIDDLE=(.226,.268,1.004,-12,11,.25)
LOW=(.227,.239,.935,-23,15,.36)
IN=[None,((.281,.21,.99),(-.224,.204,1.188)),((.234,.274,.934),(-.201,.324,1.033)),
    LOW,MIDDLE,(.222,.261,1.057,-3,4,.11),READY]
OUT=[READY,(.209,.278,1.013,-7,6,.12),LOW,(.234,.244,.951,-26,18,.44),
     ((.241,.212,1.034),(-.236,.255,1.125)),((.263,.14,1.023),(-.238,.17,1.017)),None]
DODGE=[READY,(.226,.198,1.012,17,9,.37),(.249,.108,1.033,47,12,.84),(.265,.061,1.132,68,13,1),
       (.267,.081,1.059,53,13,.82),(.243,.135,1.043,23,8,.42),READY]
UP=[READY,(.209,.234,1.068,3,2,.34),(.221,.196,1.035,8,1,.72),AIM]
DOWN=[AIM,(.228,.207,1.026,9,1,.78),(.208,.215,1.042,4,2,.34),READY]
IDLE=[READY,(.203,.235,1.045,0,3,0),(.205,.237,1.035,-1,2,0),(.202,.239,1.037,-1,2,0),
      (.203,.239,1.039,-1,3,0),(.202,.236,1.044,0,3,0),(.203,.235,1.048,0,3,0),READY,READY]
WALK=[(.217,.247,.993,-13,6,0),(.218,.253,1.,-14,6,0),(.228,.273,1.026,-12,8,0),
      (.222,.276,1.027,-13,9,0),(.219,.264,.989,-16,10,0),(.214,.257,.997,-17,10,0),
      (.212,.241,1.026,-16,9,0),(.215,.236,1.015,-14,7,0)]
# Six short pulses separated by dark cells. In particular the last
# original cell is unlit. Keep the grouped visual cadence independent
# of the number of rounds spent by the existing burst roll.
BURST=[(.221,.145,1.003,13,1,1),AIM]*6
SCORES=dict(Idle=IDLE,Walk=WALK,Equip=IN,Unequip=OUT,Dodge=DODGE,Raise=UP,Lower=DOWN,Burst=BURST)
EVENTS={'Equip':{3:'gripped',6:'ready'},'Unequip':{4:'hidden'},'Dodge':{3:'evade'},
        'Raise':{3:'ready'},'Lower':{3:'carry'},'Burst':{j:'discharge' for j in range(0,12,2)}}


def attach(q,goal,axes):
    offset=axes @ np.array(SUPPORT)
    raise_girdle(q,5,goal);raise_girdle(q,9,goal+offset)
    R=axes @ rot(-12)
    L=axes @ rot(-90)
    for _ in range(14):
        right=hold(q,5,goal,R,'trigger',q.p[5]+[.73,-.42,-1.08])
        left=hold(q,9,right+offset,L,'wrap',q.p[9]+[-.42,.14,-.92])
        delta=left-right-offset
        goal=right+delta*.66
        if np.linalg.norm(delta)<.001:break
    miss=float(np.linalg.norm(delta))
    if miss>.009:raise ValueError((q.tag,'hand span',miss))
    q.prop=('minigun',goal,axes)
    q.notes.update(grip=right,support=left,mount=goal+offset,muzzle=goal+axes @ [0,LENGTH,AXIS],
                   butt=goal+axes @ [0,-REAR,AXIS])
    return miss


def brace(q,m,load,dodge,pulse):
    # Body behind the hands as in the two exposed sides of 100 and 102.
    # Keep a fixed heel and the original leg lengths in both directions.
    f=load
    if dodge:cues=(-.038*f,-.101*f,.121*f,-14*f,-14*f,2*f,0)
    else:cues=(-.019*f,-.062*f-.019*pulse,.089*f-.006*pulse,-12*f-4*pulse,-17*f,0,0)
    footwork(q,m,cues)
    for leg,x,y in [(12,-.026,-.161),(16,.014,.215)]:
        axis=m[leg+2,:3,:3] @ q.zero[leg+2,:3,:3].T
        q.limb(leg,m[leg+2,:3,3]+[x*f,y*f,0.],q.p[leg]+[x*.88,.84,.12],axis)


def author(q,bank,k,room,override):
    samples=[];residuals=[]
    for i,seq in enumerate(SCORES[k]):
        donor,n=('pistol/Walk',i) if k=='Walk' else ('free/Idle',0)
        m,row=bank[donor][n]
        q.restore(donor,n,m,row)
        q.tag='minigun/'+k+str(i);q.stored=None
        q.prop=None;q.notes={};q.stock=q.previous_elbow=None;q.elbow_marks={};q.toss=0
        cue=override.get(str(i),seq)
        if cue and len(cue)==6:
            x,y,z,pitch,yaw,load=cue
            if load:brace(q,m,load,k=='Dodge',int(k=='Burst' and not i%2))
            if k=='Walk':
                z+=m[1,2,3]-bank['free/Idle'][0][0][1,2,3]
            if k=='Idle':
                look=[0,4,9,13,13,11,8,3,0][i]
                q.d[3]=rot(-look,0,look*.55) @ q.d[3]
            error=attach(q,np.array([x+room[0],y+room[1],z]),rot(pitch,0,yaw))
            residuals.append(error)
            if load:q.done=False;q.settle()
            else:finish(q,[5,9])
        elif cue:
            for j,w in zip([5,9],cue):loose(q,j,np.array(w),PROFILES[q.name],'open')
            finish(q,[5,9])
        event=EVENTS.get(k,{}).get(i)
        ms={'Idle':115,'Equip':68,'Unequip':68,'Walk':80,'Dodge':71,'Raise':58,'Lower':48}.get(k,42)
        samples.append(expose(q,ms,event,ground=bool(cue and len(cue)==6 and cue[-1])))
    result=collect(samples,'Original 142/'+str(BLOCKS[k]))
    distribute_twist(q,result,(5,6,9,10))
    return result,max(residuals)


def build(a,actor,overrides):
    q=LockedRig(a.root,actor)
    bank=load_takes(a.root/'collection-5'/actor)
    room=overrides.get(actor,{}).get('clearance',ROOM[actor])
    store={};index={}
    for k in a.keys:
        key='minigun/'+k
        edits=dict(overrides.get('common',{}).get(key,{}))
        edits.update(overrides.get(actor,{}).get(key,{}))
        t,error=author(q,bank,k,room,edits)
        store[key]=t
        index[key]=dict(mode='classic rotary',revision=revision(t),changes=edits,
                       clock=dict(ms=[x['ms'] for x in t.meta],events=EVENTS.get(k,{})),
                       original=[142,BLOCKS[k]],socket_error_m=error)
        print(actor,k,len(t),round(error*1000,2),'mm',flush=True)
    dest=a.masters/actor
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,store)
    (dest/'manifest.json').write_text(encode(dict(actor=actor,clearance=room,entries=index,
          implementation=file_hash(Path(__file__))))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','masters'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=ROOM)
    p.add_argument('--keys',nargs='+',choices=SCORES,default=list(SCORES))
    p.add_argument('--controls',type=Path)
    a=p.parse_args()
    overrides=json.loads(a.controls.read_bytes()) if a.controls else {}
    for actor in a.actors:build(a,actor,overrides)
