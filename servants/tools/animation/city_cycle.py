"""Continuous body-space study. More support samples, no new gameplay ticks."""
import argparse
from pathlib import Path
import json
import time
import math
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial.transform import Rotation,RotationSpline

from city_step import Step,pixel_density
from city_study import camera,save_views,verify_pose


class Cycle(Step):
    def __init__(self,root,name):
        super().__init__(root,name)
        self.variant=3
        path=root/'masters/city-v1'/name/'controls.npz'
        with np.load(path) as q:
            track=q['Walk']
        self.reference=track
        t=np.arange(-8,16)
        self.rotations=[RotationSpline(t,Rotation.from_matrix(track[t%8,i,:3,:3])) for i in range(13)]
        pelvis=track[:,0,:3,3]+track[:,0,:3,:3]@self.bind[0]
        self.root_track=CubicSpline(np.arange(9),np.vstack([pelvis,pelvis[0]]),bc_type='periodic')

    def sample_key(self,i):
        # Preserve per-actor link lengths. Interpolate orientations on
        # SO(3), then solve positions down the native joint hierarchy.
        self.i=i
        rotations=np.stack([r(i).as_matrix() for r in self.rotations])
        parents=[None,0,1,0,3,4,1,6,0,8,9,1,11]
        pos=[self.root_track(i)]
        for j,parent in enumerate(parents[1:],1):
            pos.append(pos[parent]+rotations[parent]@(self.bind[j]-self.bind[parent]))
        full=self.skin(list(zip(rotations,pos)))
        shift=-full[:,2].min()
        if abs(shift)>.001:raise ValueError('Unexpected ground displacement')
        full[:,2]+=shift
        self.motion[:,2,3]+=shift
        s=self.actor
        row=verify_pose(s,full,self.motion[2]@self.base,self.seam)
        row['feet']=[dict(sole=full[s.body[idx]].mean(0).tolist(),
                          floor=float(full[s.body[idx],2].min())) for idx in self.soles]
        return full,row


def registered(rows,density,angle):
    axis=np.radians([150,90,30,-30,-90,-150])
    el=np.radians(angle)
    n=len(rows)
    table=[]
    for d,a in enumerate(axis):
        mat=np.array([[-np.cos(a),np.sin(a),0.],
                      [np.sin(el)*np.sin(a),np.sin(el)*np.cos(a),-np.cos(el)]])
        vec=np.array([84*np.sin(a),32*np.cos(a)/np.sin(np.pi/3)])
        for rate in (25,60,120):
            t=np.arange(0,math.ceil(3*.3*rate)+1)/(.3*rate)
            frame=np.floor(t*n+.5).astype(int)
            pixels=frame[:,None]*vec/n
            velocity=np.diff(pixels,axis=0)
            def span(v):return float(np.linalg.norm(v[:,None]-v[None,:],axis=-1).max())
            spreads=[]
            for start in (n//2,n,n+n//2,2*n):
                select=(frame>=start)&(frame<=start+n//2)
                side=1-start//(n//2)%2
                foot=np.array([rows[k%n]['feet'][side]['sole'] for k in frame[select]])
                spreads.append(span(pixels[select]+foot@mat.T*density))
            table.append(dict(d=d,hz=rate,max_span=max(spreads),
                  correction=float(np.linalg.norm(pixels-t[:,None]*vec,axis=1).max()),
                  jump=float(np.linalg.norm(velocity,axis=1).max()),
                  rms_jerk=float(np.sqrt(np.mean(np.sum(np.diff(velocity,axis=0)**2,axis=1))))))
    return table


def bake(root,actor):
    stage='cycle-v3'
    start=time.monotonic()
    rig=Cycle(root,actor)
    cam=camera(rig.actor,153)
    out=root/'bakes'/stage/actor
    controls=root/'masters'/stage/actor
    for d in [out,controls]:d.mkdir(parents=True,exist_ok=True)
    old=json.loads((root/'bakes/city-v1'/actor/'report.json').read_text())
    report={k:v for k,v in old.items() if k!='clips'}
    rows=[]
    keys=[]
    for f in range(24):
        full,r=rig.sample_key(f/3)
        r.update(key=f,tilt=23.65,ik=rig.corrections,views=save_views(cam,out,'Walk',f,full,None,23.65))
        if f%3==0:
            r['head_angle_error']=float(np.max(abs(rig.motion[2,:3,:3]-rig.reference[f//3,2,:3,:3])))
            if r['head_angle_error']>1e-10:raise ValueError('Head motion changed')
        rows.append(r)
        keys.append(rig.motion)
        print(actor,f,round(r['height'],4),round(time.monotonic()-start,1),flush=True)
    rig.actor.assert_intact()
    d=pixel_density(actor)
    report.update(clips={'Walk':rows},study='24 samples · leg IK and periodic rotations',cycle_ms=300)
    stats=dict(registered=registered(rows,d,23.65),density=d)
    print(actor,'maxima',{k:round(max(v[k] for v in stats['registered']),3)
                          for k in ['max_span','jump','rms_jerk','correction']})
    np.savez(controls/'controls.npz',Walk=np.stack(keys))
    (out/'report.json').write_text(json.dumps(report,indent=1)+'\n')
    (out/'comparison.json').write_text(json.dumps(stats,indent=1)+'\n')


if __name__=='__main__':

    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('actor')
    bake(**vars(p.parse_args()))
