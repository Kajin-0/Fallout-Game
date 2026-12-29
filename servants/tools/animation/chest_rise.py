"""Regular Gecko only. Front landing 115/11 and its twelve-key return 115/21.

Use the A03 ground profile. Replace the old rise's swinging hind legs with
an outside knee fold and a supported push. No changes to the bind.
"""
import json
from pathlib import Path
import sys
import numpy as np

from gecko import Gecko
from gecko_motion import rot, wide_chain
from lizard import Sequence
from segment_audit import gecko_parts
from city_study import camera, save_views

# Pelvis load, back, snout, shoulder reach, tail support, drop (metres).
# The two low keys before the push and final slight settle are intentional.
CHEST = [
    (1,1,-7,1,1,.082), (.96,.97,-3,.95,.98,.092),
    (.89,.91,0,.93,.91,.12), (.78,.85,2,.80,.81,.128),
    (.64,.79,3,.67,.76,.116), (.55,.74,2,.58,.65,.09),
    (.48,.70,0,.54,.51,.073), (.42,.65,0,.42,.38,.06),
    (.34,.48,1,.31,.31,.042), (.15,.26,2,.14,.14,.018),
    (.04,.08,1,.05,.04,.004), (0,0,0,0,0,0)
]


# Forward contact, breast impact, then the same prone ground key.
DROP=[(.24,.58,-4,.72,.26,.036),(.82,.93,-12,1,.85,.112),CHEST[0]]


def press(rig,i,fall=False):
    b=Sequence(rig)
    if i==11:
        return b.sample('RiseChest',i)
    hip,lean,look,reach,tail,sink=(DROP if fall else CHEST)[i]
    b.joints={'pelvis':(rot(-33*hip,3*hip,0),rig.rest['pelvis']+[0,-.05*hip,-sink])}
    for j,pitch in [('abdomen',-91*lean),('thorax',-89*lean),('neck',-63*lean),('head',look)]:
        b.add(j,rot(pitch,3*hip,0))
    for j in range(8):
        b.add('tail'+str(j),rot((4-j)*tail,3*hip*(1-j/7),-1.8*j*tail))
    sweep=([0,.87,1] if fall else [1,.94,.74,.55])[i] if i<4 else 0
    if not sweep:
        b.feet('Idle',i,{})
    for s,side in [(-1,'.L'),(1,'.R')]:
        if sweep:
            # Feet sweep behind the crouched hips, then tuck under.
            # Solve shins to the original pad height around an outside pole.
            u=sweep
            thigh,shin,hock,pad=[a+side for a in ('thigh','shin','hock','pad')]
            b.add(thigh,np.eye(3))
            ankle=rig.rest[hock]+[s*.082*u,-.31*u,0]
            b.joints[thigh],b.joints[shin]=wide_chain(rig.rest[thigh],rig.rest[shin],
                rig.rest[hock],b.joints[thigh][1],ankle,s)
            b.joints[hock]=rot(0,0,-s*64*u),ankle
            b.add(pad,rot(0,0,-s*64*u))
        for bone,pitch in zip(('upper','fore','claw'),(-52,11,14)):
            b.add(bone+side,rot((pitch+s*4)*reach,-s*24*reach,-s*25*reach))
    m=rig.matrix(b.joints)
    m[:,1,3]-=.215
    return m,22.5+5.5*hip


def produce(master,out,indices,action):
    out.mkdir(exist_ok=True,parents=True)
    rig=Gecko(master)
    rig.neutral()
    scope,pairs=gecko_parts(rig)
    cam=camera(rig.src,186)
    report={}
    controls={}
    for i in indices:
        m,tilt=press(rig,i,action=='Forward')
        full=rig.deform(m)
        z=full[:,2].min()
        full[:,2]-=z
        m[:,2,3]-=z
        row=rig.inspect(full,m)
        row['crossings']=scope.test(full,pairs)
        row['tilt']=tilt
        print(i,'z',round(z,3),'height',round(row['height'],3),
              [round(f['floor'],3) for f in row['feet'].values()],
              {p:n for p,n in row['crossings'].items() if n},flush=True)
        row['views']=save_views(cam,out,action,i,full,None,tilt)
        report[i]=row
        controls[str(i)]=m
    np.savez_compressed(out/(action+'.npz'),**controls)
    (out/(action+'.json')).write_text(json.dumps(report))
    (out/'bind.json').write_text(json.dumps(rig.rest_data()))


if __name__=='__main__':
    produce(Path(sys.argv[1]),Path(sys.argv[2]),list(map(int,sys.argv[4:])) or range({'RiseChest':12,'Forward':3}[sys.argv[3]]),sys.argv[3])
