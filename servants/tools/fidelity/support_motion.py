"""Heavy weapon tracks, using the original 85–94 waist carry.

Poses and contacts are specified in the registered game bind space.
The leading foot, dominant hand path and rotation describe the pose,
never the player coordinates or direction. Each column is a discrete key.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from arms import hold
from defence import footwork
from gestures import expose,collect,finish,transport
from melee import PROFILES,loose,distribute_twist,raise_girdle
from rig import rot
from support_props import SUPPORT,LENGTH,REAR,AXIS
from tracks import LockedRig,load_takes,write_takes,revision,encode

BLOCKS={'Idle':85,'Walk':86,'Equip':87,'Unequip':88,'Dodge':89,
        'Raise':90,'Lower':91,'Single':92,'Burst':93,'Flame':94}
# Dominant grip XYZ, shaft elevation, angle across the torso, braced load.
READY=(.303,.254,1.048,-21,71,0)
FIRE=(.301,.091,1.004,0,0,1)
RAISE=[READY,(.31,.218,1.064,-17,56,.22),(.321,.176,1.054,-9,37,.55),
       (.322,.127,1.018,-4,14,.87),FIRE]
LOWER=[FIRE,(.313,.108,1.005,-2,8,.89),(.323,.14,1.032,-9,32,.61),
       (.315,.186,1.058,-14,58,.31),(.31,.244,1.067,-20,69,.12),READY]
SINGLE=[(.3,.05,1.012,4,0,1),(.304,.065,1.006,2,0,1),FIRE,FIRE]
BURST=[(.301,.049,1.011,4,0,1),(.302,.085,1.004,1,0,1),
       (.305,.041,1.012,4,0,1),(.309,.08,1.006,1,0,1),
       (.304,.045,1.01,3,0,1),(.302,.078,1.003,1,0,1),FIRE]
FLAME=[FIRE,(.302,.064,1.014,0,0,1),FIRE,FIRE]
WALK=[(.323,.21,1.037,-15,38,0),(.318,.226,1.051,-17,52,0),
      (.312,.247,1.066,-20,59,0),(.318,.239,1.04,-18,54,0),
      (.306,.219,1.023,-16,45,0),(.318,.231,1.057,-13,66,0),
      (.309,.26,1.064,-14,76,0),(.314,.25,1.046,-18,68,0)]
IDLE=[READY,(.293,.254,1.057,-22,69,0),(.267,.266,1.069,-21,63,0),
      (.246,.273,1.079,-21,59,0),(.244,.271,1.087,-20,58,0),
      (.244,.271,1.087,-20,58,0),(.245,.272,1.084,-21,58,0),
      (.247,.273,1.081,-21,59,0),(.26,.265,1.067,-21,63,0),
      (.286,.256,1.055,-21,69,0),READY]
EVADE=[(.322,.248,1.071,-14,68,.14),(.275,.257,1.272,15,50,.54),
       (.24,.255,1.367,31,48,.94),(.241,.256,1.368,31,48,1),
       (.254,.253,1.29,15,53,.85),(.283,.256,1.168,0,60,.5),
       (.303,.258,1.101,-15,67,.25),(.309,.254,1.075,-20,70,.1),READY]
SCORES={'Idle':IDLE,'Walk':WALK,'Raise':RAISE,'Lower':LOWER,'Dodge':EVADE,
        'Single':SINGLE,'Burst':BURST,'Flame':FLAME}
EVENTS={'Raise':{4:'ready'},'Lower':{5:'carry'},'Dodge':{3:'evade'},
        'Idle':{3:'inspect'},'Single':{0:'discharge'},'Burst':{0:'discharge',2:'discharge',4:'discharge'},
        'Flame':{0:'light',1:'sustain',2:'tail',3:'clear'}}
# Registered per-actor prop clearance, independent of armature scale.
ROOM={'Vault':(0.,0.),'Jacket':(.014,.016),'Combat':(.035,.035),
      'Leather':(.017,.031),'Metal':(.037,.036)}


def attach(q,goal,frame):
    length,back,z=LENGTH,REAR,AXIS
    left=frame @ np.array(SUPPORT)
    gripframe=frame @ rot(-17)
    fore,shape=frame @ rot(-90),'wrap'
    q.stock=None
    raise_girdle(q,5,goal)
    raise_girdle(q,9,goal+left)
    # Fit both arms to the rigid prop. Translate only the implement
    # within the compatible wrist reach of both hands.
    for _ in range(6):
        grip=hold(q,5,goal,gripframe,'trigger',q.p[5]+[.91,-.47,-1.13])
        goal=grip
        second=hold(q,9,goal+left,fore,shape,q.p[9]+[-.43,.23,-.87])
        if np.linalg.norm(second-goal-left)<.001:break
        goal=second-left
    if max(np.linalg.norm(grip-goal),np.linalg.norm(second-goal-left))>.008:
        raise ValueError((q.tag,'incompatible contacts',grip-goal,second-goal-left))
    q.prop=('heavy',goal,frame)
    q.notes.update(grip=goal,mount=goal+left,support=second,
                   muzzle=goal+frame @ [0,length,z],butt=goal+frame @ [0,-back,z])


# The single and burst columns in 92 and 93 displace the shoulders
# over a planted stance. The flame cells in 94 keep the loaded pose.
# Amplitudes are authored in rest space. These are pose weights only.
RECOIL={'Burst':(1.,.18,1.,.18,.95,.18,0.),'Single':(1.,.58,.23,0.)}
WAIST_OFFSET=(-.146,-.209)


def planted(q,mat,load,evade,kick=0.):
    r=load
    if evade:cues=(-.041*r,-.1*r,.086*r,-7*r,-7*r,-2*r,0.)
    else:cues=(-.019*r,-.062*r-.042*kick,.132*r-.014*kick,
               3*r-11*kick,-32*r,-2.5*r,0.)
    footwork(q,mat,cues)
    stance=[(12,.032,-.184),(16,-.04,.255)] if evade else [(12,-.044,-.297),(16,.024,.363)]
    for leg,dx,dy in stance:
        base=mat[leg+2,:3,3]+[dx*r,dy*r,0.]
        axis=mat[leg+2,:3,:3] @ q.zero[leg+2,:3,:3].T
        q.limb(leg,base,q.p[leg]+[.18 if leg==12 else -.1,.85,.12],axis)


# 87 and 88 are independent columns. In both, the support hand takes the
# weight over the shoulder before the dominant hand returns to its grip.
REACH=[
    None,
    ((.321,.12,1.081),(-.286,.317,1.394)),
    ((.281,.284,1.256),(-.267,.207,1.716)),
    ((.231,.395,1.544),(-.331,-.066,1.718),-111,12),
    ((.126,.371,1.756),(-.317,.144,1.852),-157,-18),
    ((.071,.408,1.738),(-.202,.365,1.791),-210,-25),
    (.262,.355,1.083,22,17,.44),
    (.316,.263,.922,-4,31,.65),
    (.321,.253,.961,-31,49,.45),
    (.31,.252,1.07,-35,62,.18),
    (.308,.243,1.074,-26,68,.05),READY]
STORE=[READY,REACH[9],REACH[8],REACH[7],REACH[6],REACH[5],REACH[4],REACH[3],
       REACH[2],REACH[1],((.32,.061,.991),(-.27,.25,1.19)),None]
SCORES.update(Equip=REACH,Unequip=STORE)
EVENTS.update(Equip={3:'visible',6:'gripped',11:'ready'},Unequip={5:'release',8:'hidden'})


def overhead(q,seq,room):
    hand,off,*arc=seq
    profile=PROFILES[q.name]
    right=np.array(hand)+[room[0],room[1],0.]
    left=np.array(off)+[-room[0],0.,room[1]*.56]
    if arc:
        pitch,yaw=arc
        transport(q,rot(-4,1,8))
        axes=rot(pitch,0,yaw)
        socket=SUPPORT
        point=left-axes @ socket
        raise_girdle(q,9,left)
        gripframe=axes @ rot(-90)
        paw=hold(q,9,left,gripframe,'wrap',q.p[9]+[-.88,.185,-.2])
        point+=paw-left
        length,back,z=LENGTH,REAR,AXIS
        q.prop=('heavy',point,axes)
        q.notes.update(mount=point+axes @ socket,support=paw,
           muzzle=point+axes @ [0,length,z],butt=point+axes @ [0,-back,z])
    else:
        loose(q,9,left,profile,'open')
    loose(q,5,right,profile,'open')
    finish(q,[5,9])


def author(q,tracks,name,room,changes):
    frames=[]
    for i,seq in enumerate(SCORES[name]):
        key,j=('pistol/Walk',i) if name=='Walk' else ('free/Idle',0)
        mat,row=tracks[key][j]
        q.restore(key,j,mat,row)
        q.tag='heavy'+name+str(i)
        q.stored=None
        q.prop=None
        q.notes={}
        q.stock=q.previous_elbow=None
        q.toss=0
        q.elbow_marks={}
        cue=changes.get(str(i),seq)
        if cue is None or len(cue)<6:
            if cue:overhead(q,cue,room)
            frames.append(expose(q,40,EVENTS.get(name,{}).get(i)))
            continue
        x,y,z,pitch,yaw,load=cue
        if load:
            kick=RECOIL.get(name)
            planted(q,mat,load,name=='Dodge',kick[i] if kick else 0.)
            if name in ('Raise','Lower','Burst','Single','Flame'):
                # Rear hand by the hip as the foregrip swings downslope.
                # Reach both sockets with the registered plate clearance.
                y+=WAIST_OFFSET[0]*load
                z+=WAIST_OFFSET[1]*load
        elif name=='Idle' and i in range(1,10):
            t=[0,.18,.5,.89,1,1,1,.9,.62,.25,0][i]
            transport(q,rot(-7*t,0,-9*t))
            # Rigid gaze toward the carried prop in the original idle.
            q.d[3]=rot(-12*t) @ q.d[3]
        x+=room[0]
        y+=room[1]
        if name=='Walk':
            z+=mat[1,2,3]-tracks['free/Idle'][0][0][1,2,3]
        attach(q,np.array([x,y,z]),rot(pitch,0,yaw))
        if load:q.settle()
        else:finish(q,[5,9])
        ms={'Idle':115,'Equip':40,'Unequip':40,'Walk':80,'Dodge':56,'Raise':58,'Lower':48}.get(name,65)
        frames.append(expose(q,ms,EVENTS.get(name,{}).get(i),ground=bool(load)))
    take=collect(frames,'Classic waist '+name+' original 142/'+str(BLOCKS[name]))
    distribute_twist(q,take,(5,6,9,10))
    if name=='Flame':
        # All six source views repeat the first column at index two.
        # Preserve the exposure and cue, sharing the exact posed surface.
        take.pose[2]=take.pose[0]
        take.meta[2]=dict(take.meta[0],event=EVENTS[name][2])
    return take


def build(root,source,out,actor,keys,controls):
    q=LockedRig(root,actor)
    tracks=load_takes(source/actor)
    room=controls.get(actor,{}).get('clearance',ROOM[actor])
    result={}
    index={}
    for name in keys:
        key='heavy/'+name
        edits=controls.get(actor,{}).get(key,{})
        t=author(q,tracks,name,room,edits)
        index[key]=dict(mode='classic waist',revision=revision(t),changes=edits,
            clock=dict(ms=[r['ms'] for r in t.meta],events={str(i):r['event']
                 for i,r in enumerate(t.meta) if r.get('event')}),original=[142,BLOCKS[name]])
        result[key]=t
    dest=out/actor
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,result)
    (dest/'manifest.json').write_text(encode(dict(actor=actor,clearance=room,entries=index))+'\n')
    print(actor,len(index),'takes',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','source','out'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=ROOM)
    p.add_argument('--keys',nargs='+',choices=SCORES,default=list(SCORES))
    p.add_argument('--controls',type=Path)
    args=p.parse_args()
    overrides=json.loads(args.controls.read_text()) if args.controls else {}
    for a in args.actors:build(args.root,args.source,args.out,a,args.keys,overrides)
