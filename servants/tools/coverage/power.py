"""Heavy equipment on the registered power suit.

143 is advanced armour. Only use it as an analogue for the loaded stance.
The actor, plated chest, stride, rest pivots and helmet are the T51b's.
Use the project equipment clocks derived from 142, not the extra flash
exposures on the other actor. No item or attack definitions live here.
"""
import argparse
import json
from pathlib import Path

import numpy as np

from arms import hold
from defence import footwork
from gestures import collect,expose,finish,transport
from melee import loose,distribute_twist
from rig import rot
from tracks import LockedRig,load_takes,write_takes,revision,encode,file_hash
import rotary,rotary_prop
import support_motion,support_props
import launcher,launcher_prop

WORK={'minigun':rotary,'heavy':support_motion,'rocketLauncher':launcher}
HAND=dict(elbow=.685,roll=2.)
SHELF=(.293,-.046,.185)
ROOM={'heavy':(.053,.048,.079),'minigun':(.054,.052,.078)}
# Seconds within a game action remain those of the equipment registry.
TIMING={'minigun':dict(Idle=115,Equip=68,Unequip=68,Walk=80,Dodge=71,Raise=58,Lower=48),
        'heavy':dict(Idle=115,Equip=40,Unequip=40,Walk=80,Dodge=56,Raise=58,Lower=48),
        'rocketLauncher':dict(Idle=115,Walk=82,Dodge=62.5)}


def start(q,source,group,k,i):
    before,n=('pistol/Walk',i) if k=='Walk' else ('free/Idle',0)
    m,meta=source[before][n]
    q.restore(before,n,m,meta)
    q.tag=group+'/'+k+str(i)
    q.stored=None
    q.prop=q.stock=q.previous_elbow=None
    q.elbow_marks={}
    q.notes={};q.toss=0
    return m


def stance(q,m,load,aim,drop,spread,lean,shock):
    # Load the two greaves at their original pivots. The second boot moves
    # only with the pose, never the actor's logical location.
    footwork(q,m,[-.016*load,-.046*load-.025*shock,drop*load-.007*shock,
                  lean*load-3.4*shock,aim*load,0.,0.])
    for j,s in [(12,-1),(16,1)]:
        foot=m[j+2,:3,3]+[.014*s*load,spread*load*s,0]
        orientation=m[j+2,:3,:3] @ q.zero[j+2,:3,:3].T
        q.limb(j,foot,q.p[j]+[-.094*s,.91,.11],orientation)
    q.d[3]=rot(z=.20*aim*load)


def open_hand(q,j,point):
    q.elbow_marks[j]=(np.array([.69 if j==5 else -.69,-.28,-.82]),1.)
    loose(q,j,np.array(point),HAND,'open')


def socket(q,j,point,axis,shape):
    side=1 if j==5 else -1
    pole=(.81,.24,-.94) if shape=='over' else (-.49,.51,-.91) if shape=='under' else (
        side*.75,-.55 if j==5 else .17,-.94)
    return hold(q,j,point,axis,shape,q.p[j]+pole)


def clasp(q,goal,r,l,azimuth):
    # Superpose the two wrist workspaces on a single rigid prop. A
    # shoulder swivel is a native joint. Do not move it by translation.
    for base,degrees in [(8,azimuth),(4,-azimuth*.22)]:
        q.d[base]=rot(z=degrees) @ q.d[base]
        q.chain(base,base+1)
    intended=goal.copy()
    for _ in range(24):
        actual=socket(q,5,goal+r[0],*r[1:])
        other=socket(q,9,actual-r[0]+l[0],*l[1:])
        e=other-l[0]-(actual-r[0])
        if np.linalg.norm(e)<.00065:break
        goal=actual-r[0]+.83*e
    point=actual-r[0]+.5*e
    q.notes.update(grip=actual,mount=point+l[0],support=other)
    return point,float(np.linalg.norm(e))*.5,float(np.linalg.norm(intended-point))


def end(q,group,pos,basis):
    q.prop=(group,pos,basis)
    if group=='rocketLauncher':
        q.notes.update(muzzle=pos+launcher_prop.FRONT*basis[:,1],butt=pos+launcher_prop.BACK*basis[:,1])
    else:
        obj=rotary_prop if group=='minigun' else support_props
        q.notes.update(muzzle=pos+basis @ [0,obj.LENGTH,obj.AXIS],butt=pos+basis @ [0,-obj.REAR,obj.AXIS])


def low(q,group,k,i,seq,m,shift,rest):
    brush=group=='heavy'
    if seq is None:return 0.,0.,False
    if len(seq)<6:
        a,b,*arc=seq
        if arc:
            transport(q,rot(-4,1,8))
            f=rot(arc[0],0,arc[1])
            left=socket(q,9,np.array(b)+[-.052,0,.043],f @ rot(-90),'wrap')
            end(q,group,left-f @ support_props.SUPPORT,f)
            q.notes.update(mount=left,support=left)
        else:open_hand(q,9,np.array(b)+[-.045,.01,.073])
        open_hand(q,5,np.array(a)+[.056,.01,.073])
        return 0.,0.,False
    x,y,z,pitch,yaw,load=seq
    if load:
        dodge=k=='Dodge'
        recoil=support_motion.RECOIL.get(k)
        kick=(recoil[i] if recoil else 0.) if brush else float(k=='Burst' and i%2==0)
        stance(q,m,load,-14 if dodge else -33 if brush else -22,
               .088 if dodge else .107 if brush else .081,
               .142 if dodge else .248 if brush else .118,
               -7 if dodge else 3 if brush else -10,kick)
        if brush and k in ('Raise','Lower','Burst','Single','Flame'):
            y-=.113*load
            z-=.158*load
    elif k=='Idle':
        if brush:
            t=[0,.18,.5,.89,1,1,1,.90,.62,.25,0][i]
            transport(q,rot(-6*t,0,-8*t))
            q.d[3]=rot(-10*t) @ q.d[3]
        else:
            tilt=[0,4,9,13,13,11,8,3,0][i]
            q.d[3]=rot(-tilt,0,tilt*.46) @ q.d[3]
    elif k=='Walk':z+=m[1,2,3]-rest[1,2,3]
    f=rot(pitch,0,yaw)
    right=(np.zeros(3),f @ rot(-17 if brush else -12),'trigger')
    left=(f @ (support_props if brush else rotary_prop).SUPPORT,f @ rot(-90),'wrap')
    point,miss,move=clasp(q,np.array([x,y,z])+shift,right,left,-18 if brush else -25)
    end(q,group,point,f)
    return miss,move,bool(load)


def shoulder(q,k,i,cue,m,shelf):
    shift=np.array(shelf);wrist=None;ground=False
    if k in ('Equip','Unequip'):
        j=i if k=='Equip' else 10-i
        if not j:return 0.,0.,False
        lean=[0,1,3,6,9,12,12,9,6,3,0][j]
        transport(q,rot(lean*.22,lean*.77,lean*.55))
        if 2<=j<=9:open_hand(q,9,[-.365-.016*lean,-.082-.007*lean,1.032+.01*lean])
        if j<5:
            open_hand(q,5,np.array(cue)+[.05,0,.049])
            return 0.,0.,False
        pitch,dx,dy,dz=cue
        shift+=[dx,dy,dz]
    else:
        pitch,load,wrist=cue
        if k=='Dodge' and i in range(1,7):
            v=[0,.47,.97,1.,.79,.43,.18,0][i]
            stance(q,m,v,-12,.163,.263,8,0)
            ground=True
        elif load and k!='Idle':
            stance(q,m,load,-28,.057,.135,-4,0)
            ground=True
        elif load:
            transport(q,rot(-7*load,0,-30*load))
            shift[1]+=.16*load
    center=q.p[2]+shift
    f=rot(pitch)
    r=(f @ [.074,.223,.018],f @ rot(90),'over')
    if wrist is True:
        l=(f @ [-.045,.317,-.07],f @ launcher.CRADLE,'under')
        center,miss,move=clasp(q,center,r,l,-35)
    else:
        if wrist is not None:open_hand(q,9,np.array(wrist)+[-.039,.012,.094])
        actual=socket(q,5,center+r[0],*r[1:])
        q.notes['grip']=actual
        move=float(np.linalg.norm(actual-center-r[0]))
        center=actual-r[0]
        miss=0.
    end(q,'rocketLauncher',center,f)
    return miss,move,ground


def operate(q,bank,group,k,override):
    book=WORK[group]
    clock=TIMING[group].get(k,{'heavy':65,'minigun':42,'rocketLauncher':48}[group])
    events=book.EVENTS.get(k,{})
    block=103+launcher.ORDER.index(k) if book is launcher else book.BLOCKS[k]
    samples=[];gaps=[];moves=[]
    for i,row in enumerate(book.SCORES[k]):
        m=start(q,bank,group,k,i)
        label=q.tag
        cue=override.get(str(i),row)
        if group=='rocketLauncher':
            gap,move,ground=shoulder(q,k,i,cue,m,override.get('shelf',SHELF))
        else:
            gap,move,ground=low(q,group,k,i,cue,m,override.get('room',ROOM[group]),bank['free/Idle'].pose[0])
        q.tag=label
        gaps.append(gap);moves.append(move)
        if ground:q.done=False;q.settle()
        elif cue:finish(q,[5,9])
        samples.append(expose(q,clock,events.get(i),ground=ground))
    t=collect(samples,'T51b equipment study 142-'+str(block))
    distribute_twist(q,t,(5,6,9,10))
    if k=='Flame':
        t.pose[2]=t.pose[0]
        t.meta[2]=dict(t.meta[0],event=events[2])
    audit=dict(mode='power suit',revision=revision(t),original=[142,block],
             analogue=[143,(block-7) if block<103 else [97,98,99,96,100,101,102,103][block-103]],
             clock=dict(ms=[clock]*len(t),events=events,reference_ms=None),gaps=gaps,
             socket_displacement=moves,overrides=override)
    return t,audit


def build(root,out,groups,edits):
    q=LockedRig(root,'T51b')
    parent=root/'heavy-v5'/q.name
    bank=load_takes(parent)
    source={k:revision(bank[k]) for k in ('free/Idle','pistol/Walk')}
    takes={};entries={}
    for group in groups:
        for k in WORK[group].SCORES:
            key=group+'/'+k
            t,r=operate(q,bank,group,k,edits.get(key,{}))
            print(key,len(t),'max gaps and IK shift mm',round(max(r['gaps'])*1000,2),
                  round(max(r['socket_displacement'])*1000,2),flush=True)
            entries[key]=r;takes[key]=t
    folder=out/q.name
    if folder.exists():raise FileExistsError(folder)
    write_takes(folder,takes)
    (folder/'manifest.json').write_text(encode(dict(actor=q.name,controls=file_hash(Path(__file__)),
                        parents=source,entries=entries))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','out'):p.add_argument(k,type=Path)
    p.add_argument('--groups',nargs='+',choices=WORK,default=list(WORK))
    p.add_argument('--controls',type=Path)
    a=p.parse_args()
    build(a.root,a.out,a.groups,json.loads(a.controls.read_bytes()) if a.controls else {})
