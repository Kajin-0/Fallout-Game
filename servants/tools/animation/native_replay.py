"""Return edited native armature deltas to each body's guarded evaluator.

Without --edited this audits a round trip against the saved controls and
rebuilds a representative exposure in six headings for each actor. The
interchange is body only. The original game supplies props and effects.
"""
import argparse
import gc
import json
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

from city_study import camera,save_views,City,verify_pose
from gecko import Gecko
from native_body import Native,PPM,TILT
from native_desk import CITY_SCALES
from native_export import read
from rigid_source import check_rigid


def rigid(frame,pivots):
    """Allow only float error in evaluated Blender rotations."""
    if not np.isfinite(frame).all() or abs(frame[:,3]-[0,0,0,1]).max()>1e-8:
        raise ValueError('Invalid matrix')
    r=frame[:,:3,:3]
    if np.max(abs(r.transpose(0,2,1)@r-np.eye(3)))>2e-5 or np.min(np.linalg.det(r))<.99998:
        raise ValueError('Scaling or reflection')
    clean=frame.copy()
    clean[:,:3,:3]=Rotation.from_matrix(r).as_matrix()
    clean[:,:3,3]+=np.einsum('ijk,ik->ij',r-clean[:,:3,:3],pivots)
    for m in clean:check_rigid(m)
    return clean


def model(root,actor,cfg):
    if actor in PPM:
        q=Native(root/'masters',actor)
        if q.controls['origin']!=cfg['source']:raise ValueError('Different source')
        order=[cfg['names'].index(k if k!='jaw' else 'head') for k in q.names]
        return q,lambda m:q.pose(m[order]),q.camera
    if actor in CITY_SCALES:
        q=City(root,actor)
        if q.actor.meta['sha256']!=cfg['source']:raise ValueError('Different city source')
        if np.max(abs(np.array(cfg['axes'])[:,:3,3]-q.bind))>1e-7:raise ValueError('Rest offset')
        def evaluate(m):
            pts=np.einsum('ijk,ik->ij',m[:,:3,:3],q.bind)+m[:,:3,3]
            full=q.skin(list(zip(m[:,:3,:3],pts)))
            return full,verify_pose(q.actor,full,m[2]@q.base,q.seam)
        return q.actor,evaluate,lambda:camera(q.actor,153)
    if actor!='Gecko':raise ValueError('Use the guide-only or costume tool for '+actor)
    q=Gecko(root)
    if q.src.meta['sha256']!=cfg['source'] or list(q.names)!=cfg['names']:raise ValueError('Different gecko')
    def evaluate(m):
        full=q.deform(m)
        return full,q.inspect(full,m)
    return q.src,evaluate,lambda:camera(q.src,186)


def replay(root,stage,out,actor,render,edit=None,key=None,index=None):
    loc=root/'masters'/stage
    cfg=read(loc/actor/'bind.json')
    dest=out/actor
    dest.mkdir(parents=True,exist_ok=True)
    src,evaluate,camera_factory=model(root,actor,cfg)
    axes=np.array(cfg['axes'])[:,:3,3]
    path=edit or loc/'blender'/(actor+'.npz')
    samples={}
    with np.load(loc/actor/'deltas.npz') as baseline,np.load(path) as data:
        if set(baseline)!=set(data):raise ValueError('Check the take list')
        if key and key not in data:raise ValueError('Missing requested take')
        for k in data:
            if key and key!=k:continue
            if baseline[k].shape!=data[k].shape:raise ValueError('Do not retime in the reimport step')
            i=index if index is not None else int(next(iter(cfg['actions'][k]['events']),len(data[k])//2))
            m=rigid(data[k][i],axes)
            original=baseline[k][i]
            full,row=evaluate(m)
            old,_=evaluate(original)
            residual=np.linalg.norm(old-full,axis=1)
            row.update(key=i,max_mm=float(residual.max()*1000),head_mm=float(residual[src.head].max()*1000))
            if not edit and row['max_mm']>.05:raise ValueError((k,'Unexpected drift mm',row['max_mm']))
            if row['local']>1e-11 or row['raster']>5e-7:raise ValueError('Head movement')
            if render and (k in ('Walk','Punch','Plant','Strike','Bite') or key or stage.startswith('reply-')):
                angle=22.5
                if actor in PPM and k!='Punch' and not stage.startswith('reply-'):angle=TILT
                if actor=='Gecko' and k in ('Back','Pool','Prone'):
                    angle=[22.5,25.25,28.][i] if k=='Back' else 28.
                if actor in CITY_SCALES:
                    sub='cycle-v3' if k=='Plant' else 'city-v1'
                    clip='Walk' if k=='Plant' else k
                    angle=read(root/'bakes'/sub/actor/'report.json')['clips'][clip][i]['tilt']
                row['views']=save_views(camera_factory(),dest,k,i,full,None,angle)
            print(actor,k,i,round(row['max_mm'],6),'mm',flush=True)
            samples[k]=row
    src.assert_intact()
    (dest/'report.json').write_text(json.dumps(dict(actor=actor,source=cfg['source'],edited=bool(edit),
                body_only=True,samples=samples),indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path);p.add_argument('stage');p.add_argument('out',type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--render',action='store_true')
    p.add_argument('--edited',type=Path)
    p.add_argument('--take');p.add_argument('--key',type=int)
    a=p.parse_args()
    if a.edited and len(a.actors)!=1:p.error('Choose the actor that supplied this world-delta bank')
    for name in a.actors:
        replay(a.root,a.stage,a.out,name,a.render,a.edited,a.take,a.key)
        gc.collect()
