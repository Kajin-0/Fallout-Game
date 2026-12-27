"""District civilian reactions, posed on the accepted worker alone.

The old unarmed sheet supplies the contact and return keys. For a held
rifle transport the registered grip as a unit through the same response.
The independent evasion column has an extra exposure and brings the
rifle up. No extra roll, transition, heading or timing source.
"""
import argparse
from pathlib import Path
import numpy as np
from arms import attach
from gestures import collect,expose
from incoming import act,matrotate,offset
from scipy.spatial.transform import Rotation
from melee import loose
from rig import rot
from tracks import LockedRig,encode,load_takes,revision,write_takes


# Metres and degrees. Offset from this worker's own standing pelvis,
# then trunk pitch, yaw, side bend, neck and moving boot lift.
FRONT=[
    (-.010,-.035,.038,-12,  9, 0,  2,0),
    (-.052,-.114,.111,-33, 21,-9,  6,0),
    (-.046,-.100,.099,-29, 17,-7,  6,0),
    (-.020,-.057,.054,-15, 12,-3,  2,0),
    (-.005,-.018,.019, -3,  3,-1,  0,0),
    None]
BACK=[
    (.011,.019,.016, 13, -4,3, -5,0),
    (.037,.037,.096, 36,-13,7,-10,0),
    (.029,.031,.081, 30,-11,5, -8,0),
    (.018,.026,.062, 21, -8,3, -5,0),
    (.003,.012,.025,  8, -2,1, -3,0),
    None]
DUCK=[
    (.026,-.048,.069,  1, -6, 3, -3,.040),
    (.073,-.133,.147,-12, 15,10, -8,.134),
    (.087,-.142,.163,-15, 18,11, -9,.151),
    (.067,-.119,.137, -9,  9, 7, -6,.109),
    (.031,-.059,.086, -3, -6, 3, -4,.041),
    (.004,-.014,.027,  6, -4, 1, -2,0),
    None]
GUARD=[
    (.003,-.014,.042,  5,-26, 0,-2,0),
    (.023,-.044,.091, -2,-23, 3,-3,.027),
    (.074,-.109,.157,-12,-12, 9,-6,.114),
    (.078,-.121,.166,-14,-11,10,-6,.121),
    (.042,-.088,.134, -9,-16, 6,-5,.069),
    (.022,-.041,.078,  0,-21, 2,-3,.025),
    (.004,-.015,.044,  4,-26, 0,-2,0),
    None]

# Wrist locations in the fixed actor frame. The near arm falls behind
# the torso on a frontal blow, the far one rises. On a rear blow the
# shoulders fold over the belt and the open hand reaches ahead.
HANDS={
    'front':[
        ((.346,-.257,.873),(-.305,.236,1.085)),
        ((.309,-.865,.875),(-.315,.221,1.640)),
        ((.327,-.820,.882),(-.319,.269,1.538)),
        ((.342,-.478,.864),(-.325,.245,1.189)),
        ((.347,-.141,.923),(-.333,.047,.946))],
    'rear':[
        ((.338,-.054,.915),(-.337,.055,.931)),
        ((.345,-.163,.798),(-.313,.529,.895)),
        ((.358,-.182,.805),(-.322,.430,.885)),
        ((.353,-.116,.886),(-.334,.330,.912)),
        ((.348,-.109,.912),(-.327,.102,.928))],
    'slip':[
        ((.291,.085,.892),(-.250,.365,1.136)),
        ((.155,.247,1.359),(-.108,.343,1.525)),
        ((.087,.264,1.353),(-.076,.367,1.428)),
        ((.169,.237,1.127),(-.152,.366,1.244)),
        ((.314,.199,.970),(-.248,.319,1.018)),
        ((.346,-.024,.901),(-.322,.056,.920))]}
STOCK=[
    (.254,.202,1.046, 3,68),
    (.252,.216,1.090,19,62),
    (.207,.245,1.145,44,53),
    (.212,.251,1.158,45,52),
    (.221,.249,1.122,30,56),
    (.242,.224,1.079,16,62),
    (.251,.211,1.049, 5,67)]


def stance(q,m,k,i,coords):
    side,travel,squat,pitch,yaw,roll,neck,lift=coords
    q.rest()
    q.tag=k+str(i)
    q.toss=0
    q.override=22.5
    q.body(side,travel,squat,pitch,yaw,roll,neck,.32*yaw)
    for j,sign in ((12,1),(16,-1)):
        end=m[j+2,:3,3].copy()
        turn=m[j+2,:3,:3] @ q.zero[j+2,:3,:3].T
        if j==16:
            end+=[-.33*lift,1.26*lift,lift]
            turn=rot(-118*lift,0,51*lift) @ turn
        q.limb(j,end,q.p[j]+[sign*.25,.84,-.05],turn)
        if np.linalg.norm(q.p[j+2]-end)>.002:
            raise ValueError('Unreachable civilian boot '+q.tag)


def beat(q,base,key,label,coords,index):
    armed=key.startswith('huntingRifle/')
    k=key.split('/')[0]+'/Idle'
    rest=base[k][0]
    idle=coords is None
    dodge=label in ('guard','slip')
    ms=(500/(8 if armed else 7)) if dodge else 280/6
    event='ready' if idle else label if index==0 else None
    if idle:
        q.restore(k,0,*rest)
        return expose(q,ms,event)
    if armed and not dodge:
        # The trader carries across the chest. Preserve its own oblique
        # stance so the forward hand stays clear in the rear projection.
        coords=(*coords[:4],coords[4]-28,*coords[5:])
    stance(q,rest[0],key,index,coords)
    if label=='guard':
        x,y,z,angle,yaw=STOCK[index]
        attach(q,'huntingRifle',np.array([x,y,z]),angle,yaw,off=True,fore=.365)
    else:
        for j,goal in zip((5,9),HANDS[label][index]):
            loose(q,j,np.array(goal),dict(elbow=.44,roll=0),'rest')
    q.settle()
    body=expose(q,ms,event,ground=True)
    if armed and not dodge:
        body=act(q,key,rest,body,index)
        body[1].update(ms=ms,event=event)
    # Keep sleeves outside the chest on the guarded crouch. Swing
    # around the line through both shoulders, then orbit each elbow
    # on the fixed shoulder-wrist axis. Neither endpoint slides.
    m,row=body
    def pole(j,angle):
        start=m[j,:3,3].copy()
        axis=m[j+2,:3,3]-start
        R=Rotation.from_rotvec(axis*np.deg2rad(angle)/np.linalg.norm(axis))
        matrotate(m,[j,j+1],R.as_matrix(),start)
    if label=='slip' and index==3:pole(5,-10)
    if label=='guard':
        tilt,bend=[(0,17),(0,10),(22,27),(15,33),(15,22),(9,17),(0,17)][index]
        offset(m,row,lift=tilt,pole=bend)
        if index in (0,6):pole(9,12)
    if label=='rear' and armed and index==1:offset(m,row,lift=7)
    q.restore(key,index,m,row)
    return expose(q,ms,event)


def build(root,base,dest):
    q=LockedRig(root,'Peasant')
    source=load_takes(base/q.name)
    checks={'free/Idle':'551370772ea7e91a06dd67cee42113db6df35f05285a212576d5f5817a0c7895',
            'huntingRifle/Idle':'1956aaa529583c14bb45c37ba4e3a57835af4bee8b808093d3b0021b0c2f6e66'}
    for key,wanted in checks.items():
        if revision(source[key])!=wanted:raise ValueError('Wrong worker registration')
    takes={};entries={}
    for family in ('free','huntingRifle'):
        for action,parts in [('React',[('front',FRONT,5),('rear',BACK,6)]),
                             ('Dodge',[('slip',DUCK,4) if family=='free' else ('guard',GUARD,34)])]:
            key=family+'/'+action
            seq=[beat(q,source,key,label,cues,i) for label,pose,block in parts
                 for i,cues in enumerate(pose)]
            take=collect(seq,'District worker '+family+' '+action)
            takes[key]=take
            clock=dict(ms=[row['ms'] for _,row in seq],
                       events={str(i):r['event'] for i,(_,r) in enumerate(seq) if r['event']},
                       cadence='District hit or evade window',reference_ms=None,
                       original=[139,[b for name,c,b in parts]])
            entries[key]=dict(mode='civilian response',revision=revision(take),clock=clock,
                              rest=family+'/Idle',source=checks[family+'/Idle'])
            print(key,len(seq),flush=True)
    dest=dest/q.name
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,takes)
    (dest/'manifest.json').write_text(encode(dict(entries=entries,actor=q.name))+'\n')


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    for field in ['root','base','dest']:cli.add_argument(field,type=Path)
    build(**vars(cli.parse_args()))
