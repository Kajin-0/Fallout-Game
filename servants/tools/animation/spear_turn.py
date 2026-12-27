"""An independent spear spin and the long cast from supplied blocks 57/58.

Both are offline study Actions. Angles follow the robust direction survey.
Spacing, handoff and cadence are authored. The existing short gameplay throw,
its clock, launch socket and projectile path are separate.
"""
from time import monotonic
from pathlib import Path
import argparse

import numpy as np
from arms import length,back
from gestures import collect,expose
from melee import shaft,retract,loose,raise_girdle,distribute_twist,pose_legs,PROFILES
from score_v1 import score,REST
from rig import rot
from tracks import create,LockedRig,SCHEMA,save_master

# Right stance then left advance. Both foot targets are expressed at the
# ankle, relative to the same standing baseline throughout a motion.
PLANT=(.28,-.012,.0,0,-8,-.257,.025,.0,0,8)
LEAD=(.28,-.012,.0,0,-8,-.279,.458,.0,0,22)
PUSH=(.26,-.008,.049,-22,29,-.279,.458,.0,0,22)


def swing():
    # R socket x, y, z, elevation, unwrapped yaw, spacing to L in metres.
    return score(17,{
        0:(.396,-.206,1.008,52,-89,0),
        1:(.349,-.238,1.104,23,-80,0),
        2:(.323,-.248,1.132,-3,-73,0),
        3:(.379,-.103,1.147,-3,-34,0),
        4:(.354,.024,1.059,0,8,.288),
        5:(.353,.185,1.06,-4,50,.358),
        6:(.227,.366,1.046,-9,90,.415),
        7:(-.083,.464,1.067,-6,144,.423),
        8:(-.403,.269,1.13,1,194,.437),
        9:(-.47,.201,1.178,4,207,.456),
        10:(-.401,.249,1.131,2,190,.438),
        11:(-.121,.482,1.077,0,134,.402),
        12:(.213,.397,1.105,0,89,.371),
        13:(.363,.223,1.092,11,48,.331),
        14:(.381,.141,1.043,31,19,.296),
        15:(.382,.035,1.005,49,-13,0),
        16:(.411,-.084,1.031,65,-45,0)},{
        0:(.035,.01,.016,2,-8,0,-2,-2),2:(.061,0,.032,5,-27,4,-4,-12),
        4:(.07,.053,.044,1,-27,4,-3,-13),
        5:(.086,.062,.036,1,-14,5,-3,-5),6:(.017,.126,.052,5,6,0,-6,4),
        7:(-.033,.221,.101,10,43,-5,-4,18),8:(-.06,.28,.131,11,77,-8,-6,36),
        9:(-.077,.279,.146,12,93,-9,-6,42),10:(-.059,.24,.125,9,77,-7,-4,36),
        11:(-.031,.189,.094,7,42,-4,-2,22),12:(.045,.117,.072,3,12,2,-5,6),
        13:(.086,.071,.049,1,-8,5,-6,-5),14:(.067,.036,.027,4,-19,5,-4,-10),
        16:(.017,.008,.008,2,-7,1,-1,-1)},{
        0:PLANT,3:PLANT,5:(.28,-.012,0,0,-8,-.195,.177,.184,-22,8),
        7:LEAD,9:PUSH,11:LEAD,13:(.28,-.012,0,0,-8,-.214,.233,.106,-12,9),15:PLANT,16:PLANT},{
        0:(-.337,.016,.941),2:(-.28,.207,1.025),3:(-.074,.371,1.127),
        15:(-.109,.326,1.176),16:(-.329,.093,.976)},
        ms=[141,105,94,85,88,94,85,69,67,131,85,83,89,104,108,120,176],
        events={'0':'wind up','4':'catch shaft','7':'plant','9':'reverse sweep','15':'release support'})


def cast():
    # The supplied frames show the spear through key seven only.
    wide=(.25,-.175,0,0,-31,-.24,.392,0,0,-8)
    drive=(.238,-.162,.134,-58,-15,-.24,.392,0,0,-8)
    return score(15,{
        0:(.405,-.124,1.05,54,8,0),
        1:(.423,-.089,1.18,2,-26,0),
        2:(.466,-.14,1.093,12,-16,0),
        3:(.546,-.308,1.114,27,-24,0),
        4:(.423,-.456,1.173,38,-34,0),
        5:(.27,-.573,1.287,35,-55,0),
        6:(.454,-.219,1.602,40,-3,0),
        7:(.206,.504,1.842,2,0,0),
        8:(.105,.803,1.548,0,0,0),9:(.013,.785,1.186,0,0,0),
        10:(.147,.673,.961,0,0,0),12:(.366,.183,.91,0,0,0),
        14:(.341,-.011,.949,0,0,0)},{
        0:REST,1:(.019,.015,.02,0,-7,2,-3,-6),2:(.047,.044,.058,-3,-24,3,-2,-16),
        3:(.074,.078,.102,-6,-39,6,0,-24),4:(.081,.071,.118,-9,-53,7,-2,-28),
        5:(.081,.047,.101,-13,-58,9,-4,-31),6:(.012,.109,.099,-10,-28,-4,-7,-16),
        7:(-.065,.197,.084,14,18,-9,-3,3),8:(-.082,.267,.108,26,37,-12,-9,12),
        9:(-.09,.26,.146,33,39,-8,0,15),10:(-.044,.218,.11,24,30,-5,2,11),
        12:(.012,.073,.049,9,11,2,-2,4),14:REST},{
        0:PLANT,1:PLANT,2:(.283,-.121,0,0,-17,-.217,.113,.135,-24,-1),
        4:wide,6:wide,8:drive,9:drive,11:(.255,.021,.114,-28,8,-.24,.392,0,0,-8),
        12:(.28,.03,0,0,1,-.244,.311,.067,-22,2),14:PLANT},{
        0:(-.343,.033,.969),1:(-.254,.401,1.238),2:(-.087,.572,1.46),
        4:(.086,.658,1.615),5:(.112,.552,1.788),6:(-.252,.46,1.491),
        7:(-.456,.267,1.097),8:(-.399,.096,.98),9:(-.404,.163,.92),
        11:(-.391,.292,.946),14:(-.343,.032,.965)},
        ms=[107,90,97,104,116,138,81,69,78,103,114,110,112,115,169],
        events={'1':'raise','4':'plant','5':'draw back','7':'release','9':'follow through','14':'return'},
        free_after=7)


def hold(q,row,i,profile,last):
    x,y,z,pitch,yaw,gap=row['implement'][i]
    f=rot(pitch,0,yaw)
    direction=f[:,1]
    side=rot(0,0,yaw)[:,0]
    socket=np.array([x,y,z])+side*profile['space']
    if pitch>40 or gap==0 and yaw<-60:
        socket[0]+=profile['reach']
    if i<=row.get('free_after',len(row['ms'])):
        offsets={5:0}
        if gap:offsets[9]=gap
        for j,k in offsets.items():
            raise_girdle(q,j,socket+k*direction)
        def choose(j,k):
            other=socket+direction*(gap-k) if gap else None
            spec=dict(profile,bounds=(-back['spear']-k,length['spear']-k,other))
            if j in q.elbow_marks:
                pole,weight=q.elbow_marks[j]
                spec.update(elbow_target=(q.p[j]+pole,weight))
            return shaft(q,j,socket+k*direction,f,spec,last,False,True)
        for _ in range(2):
            pick=[choose(j,k) for j,k in offsets.items()]
            for _ in range(12):
                for u in pick:
                    socket+=retract(q,u.j,socket+offsets[u.j]*direction-u.offset,.002)
        for u in pick:
            goal=socket+offsets[u.j]*direction
            got=q.grasp(u.j,goal,u.frame,u.shape,u.pole)
            if np.linalg.norm(got-goal)>.001:raise ValueError(('Missed grip',q.name,i,u.j))
            if u.j==5:q.notes.update(grip=got)
            else:q.notes.update(mount=goal,support=got)
        q.prop=('spear',socket,f)
        q.notes.update(tip=socket+direction*length['spear'],butt=socket-direction*back['spear'])
    else:
        loose(q,5,np.array([x,y,z]),profile,'open' if i<11 else 'rest')
    if not gap:
        loose(q,9,np.array(row['other'][i])+[-profile['space'],0,0],profile,'open' if i<12 else 'rest')


def take(q,key,row,profile):
    q.rest()
    neutral=q.skin()
    q.support={j:neutral[q.w[:,j+2:j+4].sum(1)>.65]-q.home[j+2] for j in [12,16]}
    last=None
    samples=[]
    for i,ms in enumerate(row['ms']):
        q.rest()
        q.tag=key+str(i)
        q.override=22.5
        q.previous_elbow=last
        q.elbow_marks={int(j):(np.array(v[:3]),v[3]) for j,v in row.get('marks',{}).get(str(i),{}).items()}
        pose_legs(q,row,i,profile,None)
        hold(q,row,i,profile,last)
        q.settle()
        samples.append(expose(q,ms,row['events'].get(str(i)),ground=True))
        last={j+2:q.d[j+2].copy() for j in (5,9)}
        last.update({j+1:q.p[j+1].copy() for j in (5,9)})
    result=collect(samples,'A01 long spear study')
    distribute_twist(q,result)
    return result


def build(masters,stage,name):
    start=monotonic()
    edits=masters/('edits-'+stage)
    p=create(edits/'profiles'/(name+'.json'),dict(schema=SCHEMA,actor=name,controls=PROFILES[name],overrides={}))
    data=create(edits/'scores.json',dict(schema=SCHEMA,actions={'spear/Swing':swing(),'spear/Cast':cast()}))
    assert p['actor']==name and p['schema']==data['schema']==SCHEMA
    q=LockedRig(masters,name)
    out={}
    for k,row in data['actions'].items():
        for field,v in p['overrides'].get(k,{}).items():
            if field=='marks':
                row['marks']=v
            else:
                for idx,cue in v.items():row[field][int(idx)]=cue
        out[k]=take(q,k,row,p['controls'])
        if k in p.get("swivels",{}):
            from pole_search import replay
            replay(q,out[k],k,p["swivels"][k])
    folder=masters/stage/name
    folder.mkdir(exist_ok=True,parents=True)
    save_master(q,folder,{},out,p,out,{},start)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('stage')
    p.add_argument('names',nargs='+')
    a=p.parse_args()
    for name in a.names:build(a.masters,a.stage,name)
