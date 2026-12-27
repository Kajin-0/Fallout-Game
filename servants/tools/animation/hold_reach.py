"""Replay armor-specific corrections while preserving the registered tool.

Only the right clavicle and the two arm chains may move. The second controller is for the jacket
counterarm. Parent digests bind each clearance score to the exact approved
take, including any earlier support-hand registration. No runtime redirect.
"""
import argparse
from pathlib import Path
from time import monotonic
import json
import numpy as np

import hands
from dopesheet import clock
from grip_arcs import apply
from rig import rot,unit
from scipy.spatial.transform import Rotation
from spear_sleeve import clone
from pole_search import replay
import counterarm
from surface import Surface
from control_audit import contacts
from props import equipment
from tracks import LockedRig,load_takes,save_master,revision,SCHEMA,encode

PARENT={'spear/Drive':'spear/Thrust','huntingRifle/Seat':'huntingRifle/Equip'}


def sample(q,mesh,k,t,i):
    q.restore(k,i,*t[i])
    prop=equipment(q) if q.prop is not None else None
    result=mesh.snapshot(prop[0][prop[1]] if prop is not None else None)
    hand,_,_,ids=hands.posed(q,5)
    v=q.p[7]-q.p[6]
    bend=np.rad2deg(np.arccos(np.clip(-q.d[7,:,2]@v/np.linalg.norm(v),-1,1)))
    return dict(bend=float(bend),edge_p99=result['edge_ratios']['armR']['p99'],
        crossings={k:r['triangles'] for k,r in result['crossings'].items() if r['triangles']},
        contacts=contacts(q,t.meta[i]),floor=q.metrics[-1]['floor'],
        head=q.metrics[-1]['local']),hand[ids==1]


def generate(q,mesh,base,key,ctl):
    k=PARENT[key]
    if revision(base)!=ctl['parent']:raise ValueError('Base motion changed for '+key)
    prepared=clone(base)
    for j,(tilt,spread) in ctl['clavicle'].items():
        i=int(j)
        if not ctl['right'][i] or np.hypot(tilt,spread)>18:
            raise ValueError('Clavicle requires an explicit, bounded reach')
        delta=rot(y=tilt,z=spread)
        sample_pose=prepared.pose[i]
        anchor=sample_pose[4,:3,3].copy()
        sample_pose[4,:3,:3]=delta@sample_pose[4,:3,:3]
        sample_pose[5,:3,3]=anchor+delta@(sample_pose[5,:3,3]-anchor)
        if 'shoulderA' in prepared.meta[i]['points']:
            prepared.meta[i]['points']['shoulderA']=sample_pose[5,:3,3].tolist()
    study=apply(q,prepared,k,ctl['right'])
    if ctl.get('left'):
        if any(set(j)!={'9'} for j in ctl['left'].values()):
            raise ValueError('Unexpected counterarm index')
        replay(q,study,k,ctl['left'])
    if 'counter' in ctl or 'axial' in ctl:
        study=counterarm.apply(study,ctl.get('counter',[0]*len(study)),ctl.get('axial'))
    for j,pair in ctl.get('left_roll',{}).items():
        pose=study.pose[int(j)]
        for bone,angle in zip((9,10),pair,strict=True):
            if not angle:continue
            if abs(angle)>24:raise ValueError('Unreviewed roll')
            axis=unit(pose[bone+1,:3,3]-pose[bone,:3,3])
            pose[bone,:3,:3]=Rotation.from_rotvec(axis*np.deg2rad(angle)).as_matrix()@pose[bone,:3,:3]
    cover=[0,1,2,3,8,*range(12,20)]
    if not np.array_equal(base.pose[:,cover],study.pose[:,cover]):
        raise ValueError('Head, supports or pivot moved')
    study.source=base.source+' + body-only reach study'
    schedule=clock(q.name,k,base)
    measured=[]
    for i,row in enumerate(study.meta):
        if row.get('prop')!=base.meta[i].get('prop'):
            raise ValueError('Weapon changed')
        for name in ('grip','support','mount','muzzle','tip','butt'):
            if row['points'].get(name)!=base.meta[i]['points'].get(name):
                raise ValueError('Socket changed')
        row.update(ms=schedule.ms[i],event=schedule.events.get(i),source_pose=[k,i])
        old,f0=sample(q,mesh,k,base,i)
        new,f1=sample(q,mesh,key,study,i)
        if new['crossings'] or max(new['contacts'].values(),default=0.)>10.:
            raise ValueError((q.name,key,i,new))
        if new['floor']<-.005:raise ValueError('Ground registration lost')
        if key=='huntingRifle/Seat' and row.get('prop') is not None:
            delta=float(1.e3*np.linalg.norm(f1-f0,axis=1).max())
            if delta>10.:raise ValueError(('Index contact moved',delta))
        else:delta=None
        measured.append(dict(before=old,after=new,trigger_index_change_mm=delta))
    return study,measured


def build(root,stage,actor,diagnostics):
    start=monotonic()
    profile=json.loads((root/('edits-'+stage)/(actor+'.json')).read_text())
    if profile['actor']!=actor or profile['schema']!=SCHEMA:
        raise ValueError('Incompatible suit')
    takes=load_takes(root/'collection-5'/actor)
    q=LockedRig(root,actor)
    mesh=Surface(q)
    out={}
    trials={}
    for key,score in profile['actions'].items():
        out[key],trials[key]=generate(q,mesh,takes[PARENT[key]],key,score)
    folder=root/stage/actor
    folder.mkdir(parents=True,exist_ok=True)
    q.audit()
    save_master(LockedRig(root,actor),folder,{},out,profile,out,{},start)
    diagnostics.mkdir(parents=True,exist_ok=True)
    (diagnostics/(actor+'.json')).write_text(encode(trials)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('stage')
    parser.add_argument('diagnostics',type=Path)
    parser.add_argument('actors',nargs='+')
    args=parser.parse_args()
    for name in args.actors:build(args.root,args.stage,name,args.diagnostics)
