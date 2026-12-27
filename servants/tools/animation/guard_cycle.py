"""Two-foot guard with separate preparation, weight changes and release.

The non-combat hold is taken from each project's accepted rig. A forward
left hand covers the line while the right elbow protects the ribs. These
are inferred performances and cannot emit combat events.
"""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic
import numpy as np
from gestures import expose,collect
from melee import loose,PROFILES
from rig import rot
from stride_change import link,bent
from tracks import LockedRig,create,load_takes,save_master,revision,SCHEMA


def cues():
    # Body load, left and right wrist centres. Keep both hands outside the
    # protected neck, head and helmet. Coordinates are in metres.
    return dict(schema=SCHEMA,holds={
        'cover':dict(body=[.016,-.018,.089,10,-24,-2,-1,-11],
                     right=[.172,.318,1.346],left=[-.17,.463,1.342]),
        'check':dict(body=[-.043,.022,.117,13,-29,-3,1,-14],
                     right=[.16,.341,1.323],left=[-.112,.6,1.291]),
        'slip':dict(body=[.067,-.052,.128,8,-15,6,-2,-6],
                    right=[.219,.305,1.283],left=[-.153,.429,1.377]),
        'watch':dict(body=[.034,-.026,.08,8,-21,0,-1,-8],
                     right=[.199,.308,1.321],left=[-.183,.441,1.265])},
        arcs={
           'free/Prepare':[['idle','cover',[0,.052,.169,.38,.624,.83,.951,1.],[63,57,48,44,42,48,57,89]]],
           'free/Guard':[['cover','check',[0,.15,.52,.88,1.],[124,85,75,71]],
                         ['check','slip',[0,.18,.43,.72,.94,1.],[78,83,93,91,104]],
                         ['slip','watch',[0,.23,.64,1.],[115,99,92]],
                         ['watch','cover',[0,.22,.63,.92,1.],[97,109,102,115,97]]],
           'free/LowerGuard':[['cover','watch',[0,.24,.73,1.],[69,62,60]],
                              ['watch','idle',[0,.105,.293,.561,.79,.936,1.],[53,49,49,54,60,76,115]]]},
        events={'free/Prepare':{'2':'raise','7':'cover'},
                'free/Guard':{'0':'guard','4':'probe','9':'slip','12':'watch','16':'cover'},
                'free/LowerGuard':{'3':'release','9':'rest'}})


def pose(q,idle,row,profile):
    s=profile['space']
    q.rest()
    x,y,dip,lean,yaw,bank,look,hip=row['body']
    q.body(x,y,dip,lean,yaw*profile['chest'],bank,look,hip)
    q.d[3]=rot(look-lean*.34,bank*.23,yaw*.19)
    for j in (12,16):
        side=1 if j==12 else -1
        goal=idle[j+2,:3,3]
        q.limb(j,goal,q.p[j]+[side*.29,1.,0.],np.eye(3))
    q.previous_elbow=None
    q.elbow_marks={5:([.48,-.275,-.77],1),9:([-.44,-.24,-.72],1)}
    for j,sign,k in [(5,1,'right'),(9,-1,'left')]:
        goal=np.array(row[k])+np.array([sign*s,profile['reach'],0.])
        loose(q,j,goal,profile,shape='wrap',up=np.array([0.,-.65,1.]))
    q.settle()
    return q.matrices()


def cycle(q,bank,score,profile):
    neutral=bank['free/Idle'].pose[0].astype('d')
    positions={'idle':neutral}
    for tag,row in score['holds'].items():
        c={**row,**profile['overrides'].get(tag,{})}
        positions[tag]=pose(q,neutral,c,profile['controls'])
    out={}
    for k,arcs in score['arcs'].items():
        frames=[]
        for j,(a,b,phase,ms) in enumerate(arcs):
            if phase[0]!=0 or phase[-1]!=1 or len(phase)!=len(ms)+int(j!=len(arcs)-1):
                raise ValueError('Guard cue seam')
            if j and arcs[j-1][1]!=a:raise ValueError('Missing preparation')
            for t,dt in zip(phase[:len(ms)],ms,strict=True):
                m=link(positions[a],positions[b],t)
                for joint in (12,16):
                    end=joint+2
                    toe=np.linalg.solve(neutral[end,:3,:3],neutral[end+1,:3,3]-neutral[end,:3,3])
                    bent(m,joint,neutral[end,:3,3],neutral[end:end+2,:3,:3],toe)
                u=t if a=='idle' else 1.-t if b=='idle' else 1.
                def fist(delay):
                    return 'wrap' if u>=delay else 'loose' if u>.1 else 'rest'
                q.restore(k,len(frames),m,dict(hands=[fist(.48),fist(.34)]))
                for bone in (5,9):q.notes['elbow'+str(bone)]=q.p[bone+1].copy()
                matrix,row=expose(q,dt,score['events'][k].get(str(len(frames))),ground=True)
                row.update(plant=['R','L'],phase=a+' to '+b)
                frames.append((matrix,row))
        out[k]=collect(frames,'Inferred guard, both feet planted')
    def check(a,b):
        assert np.max(abs(a-b))<1.e-6,'Guard overlap'
    enter,guard,leave=(out[k].pose for k in ['free/Prepare','free/Guard','free/LowerGuard'])
    check(enter[0],leave[-1]);check(enter[-1],guard[0])
    check(guard[-1],leave[0]);check(guard[0],guard[-1])
    return out


def build(root,stage,actor):
    t=monotonic()
    q=LockedRig(root,actor)
    db=load_takes(root/'collection-4'/actor)
    edits=root/('edits-'+stage)
    data=create(edits/'guard.json',cues())
    base=revision(db['free/Idle'])
    p=create(edits/'profiles'/(actor+'.json'),dict(schema=SCHEMA,actor=actor,
           controls=PROFILES[actor],base=base,overrides={}))
    if (p['base']!=base or p['actor']!=actor or data['schema']!=SCHEMA or p['schema']!=SCHEMA):
        raise ValueError('Guard rig mismatch')
    takes=cycle(q,db,data,p)
    dest=root/stage/actor
    dest.mkdir(exist_ok=True,parents=True)
    save_master(q,dest,{},takes,p,takes,{},t)


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('stage')
    parser.add_argument('actors',nargs='+')
    opt=parser.parse_args()
    for name in opt.actors:build(opt.root,opt.stage,name)
