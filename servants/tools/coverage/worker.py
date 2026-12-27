"""Civilian actions from actor strip 139. The worker keeps his own bind.

Each row specifies drop, pitch, yaw, rib roll, advance, lead-hand target,
opposite-hand target and optional head pitch. The feet remain on their
original support except for the clear step in the throw and punch.
"""
from pathlib import Path
import argparse
import numpy as np
from tracks import LockedRig,write_takes,load_takes,revision,encode
from gestures import collect,expose
from melee import loose,distribute_twist
from rig import rot,hands

REST='551370772ea7e91a06dd67cee42113db6df35f05285a212576d5f5817a0c7895'
PROFILE=dict(elbow=.44,roll=0.)
ARM=(-.34,-.09,.92)
SURVEY=[
 None,
 (.03,7,4,3,.01,(.411,.426,1.487),ARM,-5),
 (.052,16,9,-6,.015,(.231,.146,1.86),ARM,-12),
 (.066,22,13,-9,.01,(.099,.036,1.815),(-.38,-.13,1.01),-11),
 (.068,23,13,-10,.01,(.071,.01,1.81),(-.39,-.093,.97),-11),
 (.067,23,13,-11,.01,(.041,.049,1.82),(-.39,-.093,.97),-11),
 (.067,23,13,-11,.01,(.074,.012,1.81),(-.39,-.093,.97),-11),
 (.064,22,12,-9,.012,(.104,.057,1.825),(-.39,-.103,.99),-11),
 (.052,14,8,-3,.01,(.242,.109,1.86),(-.36,-.081,.93),-7),
 (.036,9,4,2,.009,(.401,.401,1.241),(-.34,-.05,.93),-4),
 (.022,5,1,0,0,(.347,.079,.936),ARM,-2),None]
PUNCH=[
 (.042,9,-12,6,-.015,(.431,-.13,1.221),(-.213,.357,1.37)),
 (.069,14,-22,8,-.034,(.487,-.097,1.384),(-.174,.458,1.285)),
 (.085,13,-27,5,-.03,(.508,-.096,1.494),(-.153,.44,1.353)),
 (.078,15,3,2,.031,(.365,.278,1.611),(-.32,.257,1.269)),
 (.101,25,34,-8,.119,(.063,.919,1.232),(-.414,-.199,1.27)),
 (.132,33,42,-11,.14,(-.08,.884,.962),(-.398,-.314,1.339)),
 (.118,29,37,-8,.129,(-.143,.733,.866),(-.406,-.303,1.202)),
 (.092,23,22,-6,.079,(.086,.552,.801),(-.382,-.131,1.07)),
 (.069,16,12,1,.048,(.233,.24,.82),(-.309,-.039,.938)),
 (.042,8,5,1,.026,(.32,.129,.903),(-.308,-.074,.929)),None]
PICKUP=[
 (.085,17,1,-1,.024,(.31,.201,.783),(-.33,.192,.858),-13),
 (.194,32,2,3,.02,(.311,.364,.558),(-.297,.271,.764),-16),
 (.341,51,5,4,.008,(.243,.493,.324),(-.342,.329,.581),-20),
 (.436,64,9,12,-.031,(.176,.564,.134),(-.319,.262,.52),-17),
 (.445,65,10,12,-.032,(.138,.584,.121),(-.322,.264,.539),-17),
 (.332,53,5,6,-.012,(.171,.627,.379),(-.312,.298,.701),-19),
 (.203,36,2,3,.018,(.216,.451,.628),(-.329,.234,.798),-12),
 (.061,16,1,1,.016,(.276,.232,.942),(-.338,.064,.933),-5),None]
REACH=[
 None,
 (.057,14,1,0,.025,(.244,.49,1.089),(-.316,.358,1.15)),
 (.082,21,0,0,.055,(.198,.641,1.21),(-.223,.662,1.212)),
 (.096,26,0,0,.074,(.174,.779,1.219),(-.184,.761,1.272)),
 (.103,28,1,1,.086,(.175,.821,1.244),(-.154,.793,1.24)),
 (.095,25,1,0,.075,(.174,.718,1.207),(-.193,.765,1.212)),
 (.097,27,0,0,.078,(.172,.796,1.25),(-.155,.813,1.261)),
 (.093,26,0,0,.064,(.186,.735,1.186),(-.178,.77,1.241)),
 (.089,22,0,0,.055,(.235,.592,1.18),(-.215,.597,1.194)),
 (.061,16,1,0,.026,(.292,.431,1.012),(-.286,.454,1.063)),
 (.032,9,1,0,.023,(.328,.206,.947),(-.325,.141,.959)),None]
THROW=[
 (.057,14,-10,3,.02,(.277,.231,1.184),(-.25,.074,.981)),
 (.092,18,-17,7,.013,(.401,-.29,1.41),(-.169,.478,1.22)),
 (.067,4,-28,9,-.042,(.392,-.391,1.61),(-.133,.475,1.301)),
 (.094,-7,-34,8,-.056,(.331,-.253,1.894),(-.113,.476,1.322)),
 (.063,5,4,2,.026,(.272,.262,1.916),(-.326,.189,1.217)),
 (.098,26,32,-9,.144,(.054,.862,1.513),(-.421,-.246,1.216)),
 (.138,37,47,-12,.204,(-.053,.856,1.035),(-.373,-.324,1.39)),
 (.119,33,38,-8,.171,(-.164,.702,.857),(-.409,-.292,1.202)),
 (.093,21,26,-4,.116,(.092,.476,.853),(-.397,-.19,1.118)),
 (.057,16,12,1,.061,(.217,.26,.839),(-.33,-.042,.927)),
 (.042,9,4,1,.023,(.314,.14,.91),ARM),None]
ACTIONS={
 'Survey':(0,SURVEY,[115]*12,{3:'reach crown',8:'release'}),
 'Pickup':(2,PICKUP,[82]*9,{4:'grip'}),
 'Use':(3,REACH,[82]*12,{4:'contact',7:'release'}),
 'Punch':(7,PUNCH,[65]*4+[500/7]*7,{4:'contact'}),
 'Throw':(8,THROW,[79]*12,{5:'release'})}


def stance(q,rest,k,i,coord):
    drop,pitch,yaw,roll,advance,r,l,*neck=coord
    q.rest()
    q.tag='free/'+k+str(i);q.toss=0;q.override=22.5
    q.body(0,advance,drop,pitch,yaw,roll,neck[0] if neck else -2,yaw*.38)
    for j,sign in [(12,1),(16,-1)]:
        goal=rest[j+2,:3,3].copy()
        basis=rest[j+2,:3,:3] @ q.zero[j+2,:3,:3].T
        if k in ('Throw','Punch'):
            # The exposed lead step belongs only to these two strips.
            front=[0,.045,.101,.178,.234,.234,.234,.198,.109,.068,.021,0]
            lift=[0,.038,.072,.032,0,0,0,.037,.064,.021,0,0]
            if j==16:
                goal+=[0,front[i],lift[i]]
                basis=rot(-105*lift[i],0,42*lift[i]) @ basis
            if j==12 and i in (4,5,6):
                heel=.051 if k=='Throw' else .023
                goal+=[0,.024,heel]
                basis=rot(-heel*330,0,8) @ basis
        q.limb(j,goal,q.p[j]+[sign*.26,.81,-.035],basis)
        if np.linalg.norm(q.p[j+2]-goal)>.005:raise ValueError('Unreachable boot '+q.tag)
    q.elbow_marks={}
    if k=='Survey' and 2<=i<=8:
        q.elbow_marks[5]=(np.array([.72,.28,-.22]),1.)
        if 3<=i<=7:
            # Fixed crown clearance in the common rest frame. The elbow
            # points out and the hand crosses towards the opposite side.
            r=q.p[3]+[.161,.041 if i%2 else .093,.248]
        else:r=q.p[3]+[.21,.20,.238]
    if k=='Punch' and i<=4:q.elbow_marks[5]=(np.array([.72,-.14,.16]),1.)
    for j,goal in [(5,r),(9,l)]:
        mode='wrap' if (k=='Punch' or k=='Throw' and i<5) else 'open' if k in ('Pickup','Use') else 'rest'
        loose(q,j,np.array(goal),PROFILE,mode)
    if k=='Survey' and 2<=i<=8:
        direction=[-.98,.16,-.04] if 3<=i<=7 else [-.70,.24,.63]
        q.mount(5,hands.frame(np.array(direction),np.array([0.,1.,0.])),'open')
    q.settle()


def develop(q,source,k):
    block,track,ms,markers=ACTIONS[k]
    rest=source['free/Idle'][0]
    assert revision(source['free/Idle'])==REST
    samples=[]
    for i,coord in enumerate(track):
        if coord is None:q.restore('free/Idle',0,*rest)
        else:stance(q,rest[0],k,i,coord)
        samples.append(expose(q,ms[i],markers.get(i),ground=coord is not None))
    t=collect(samples,'Worker '+str(block))
    distribute_twist(q,t,(5,6,9,10))
    return t,dict(mode='native worker',revision=revision(t),source=REST,rest='free/Idle',
                  clock=dict(ms=ms,events=markers,cadence='NPC fist clock' if k=='Punch' else 'Study rate',
                             reference_ms=None,original=[139,block]))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','dest'):p.add_argument(k,type=Path)
    p.add_argument('actions',nargs='+',choices=list(ACTIONS))
    a=p.parse_args()
    root=a.root
    q=LockedRig(root,'Peasant')
    base=load_takes(root/'actions-v5/Peasant')
    result={};entries={}
    for k in a.actions:
        key='free/'+k
        result[key],entries[key]=develop(q,base,k)
        print(key,len(result[key]),flush=True)
    out=a.dest/q.name
    if out.exists():raise FileExistsError(out)
    write_takes(out,result)
    (out/'manifest.json').write_text(encode(dict(entries=entries,actor=q.name))+'\n')
