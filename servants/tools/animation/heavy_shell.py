"""Body-only plate / sweep trials on the registered heavy action set.

Retain each source exposure and the heavy-specific combat clock. Only body
chain orientations change. The helmet follows the thoracic plate rigidly,
and floor contact is solved at the lifted boot, never the planted leg.
"""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic
import numpy as np
from scipy.spatial.transform import Rotation
from body_motion import rigid_matrix
from rig import align
from dopesheet import clock
from gestures import collect,expose
from stride_change import bent
from tracks import LockedRig,load_takes,create,save_master,revision,SCHEMA


NAMES={'Kick':'PlateKick','Hit1':'Reel','Punch':'PlatePunch','Dodge':'Duck'}


def score():
    return dict(
      Kick=dict(right=[0,6,17,18,9,3,0,0,0,0,0,0,2,6,9,0],
                left=[0,0,0,0,12,24,37,27,13,3,0,0,0,0,0,0],
                toe_lift_mm={'2':8,'11':13,'12':5},impact=6),
      Dodge=dict(right=[3,15,19,10,3,0,0,0],left=[4,24,27,15,3,0,0,0]),
      Hit1=dict(right=[0]*4,left=[0]*4),
      Punch=dict(right=[4,13,3,0,0,0,0,0],left=[0]*8,impact=3))


def flank(m,j,direction,angle):
    if not angle:return
    arm=m[j:j+3]
    centre=arm[0,:3,3].copy()
    axis=np.cross(arm[-1,:3,3]-centre,direction)
    n=np.linalg.norm(axis)
    if n<1.e-5:raise ValueError('Undefined arm relief')
    turn=Rotation.from_rotvec(np.radians(angle)*axis/n).as_matrix()
    arm[:,:3,:3]=turn@arm[:,:3,:3]
    arm[:,:3,3]=(arm[:,:3,3]-centre)@turn.T+centre


def guard(m,rigid,j,goal):
    # Directions in the actor's chest frame. Never scale a plate. Carry
    # the wrist with the bracer to preserve the original signed hand frame.
    for b,aim in zip((j,j+1),goal,strict=True):
        point=rigid[:3,3]+rigid[:3,:3]@aim
        base=m[b,:3,3].copy()
        turn=align(m[b+1,:3,3]-base,point-base)
        members=m[b:j+3]
        members[:,:3,:3]=turn@members[:,:3,:3]
        members[:,:3,3]=(members[:,:3,3]-base)@turn.T+base


def ground(q,k,i,m,row,height):
    desired=m[18,:3,3].copy()
    ankle=m[18:20,:3,:3].copy()
    local_toe=np.linalg.solve(ankle[0],m[19,:3,3]-m[18,:3,3])
    ids=q.w[:,18:20].sum(1)>.69
    before=m.copy()
    for attempt in range(6):
        q.restore(k,i,m,row)
        z=float(q.skin()[ids,2].min())
        diff=height-z
        if abs(diff)<.00005:return
        desired[2]+=diff
        m[:]=before
        bent(m,16,desired,ankle,local_toe)
    raise ValueError('Unresolved toe placement')


def revise(q,name,original,cues):
    key='free/'+NAMES[name]
    source='free/'+name
    timing=clock(q.name,source,original)
    if len(original)!=len(cues['right']) or len(original)!=len(cues['left']):
        raise ValueError('Unregistered timing')
    result=[]
    for i,(prior,r) in enumerate(original):
        m=prior.astype('d')
        rigid=rigid_matrix(m,q.neutral)[1]
        m[2:4]=rigid@q.neutral[2:4]
        flank(m,5,rigid[:3,0],cues['right'][i])
        flank(m,9,-rigid[:3,0],cues['left'][i])
        for j,label in [(5,'protect_R'),(9,'protect_L')]:
            edit=cues.get(label,{}).get(str(i))
            if edit:guard(m,rigid,j,edit)
        goal=cues.get('toe_lift_mm',{}).get(str(i))
        if goal is not None:ground(q,key,i,m,r,goal/1000)
        assert np.array_equal(m[12:16],prior[12:16])
        impact=i==cues.get('impact')
        if impact:
            limb=slice(16,20) if name=='Kick' else slice(5,8)
            assert np.array_equal(m[limb],prior[limb])
        q.restore(key,i,m,r)
        q.notes['elbow5']=q.p[6]
        q.notes['elbow9']=q.p[10]
        posed,info=expose(q,timing.ms[i],'strike pose' if impact else None)
        info['source_pose']=[source,i]
        result.append((posed,info))
    return collect(result,'Plate constraint on registered T51b '+name)


def build(root,stage):
    t=monotonic()
    name='T51b'
    q=LockedRig(root,name)
    sources=load_takes(root/'heavy-v5'/name)
    signatures={k:revision(sources['free/'+k]) for k in NAMES}
    profile=create(root/('edits-'+stage)/'heavy.json',dict(schema=SCHEMA,
        actor=name,bases=signatures,actions=score()))
    if profile['bases']!=signatures or profile['actor']!=name or profile['schema']!=SCHEMA:
        raise ValueError('Unmatched power armor')
    out={}
    for label,cues in profile['actions'].items():
        out['free/'+NAMES[label]]=revise(q,label,sources['free/'+label],cues)
    folder=root/stage/name
    folder.mkdir(parents=True,exist_ok=True)
    save_master(q,folder,{},out,profile,out,{},t)


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    build(**vars(p.parse_args()))
