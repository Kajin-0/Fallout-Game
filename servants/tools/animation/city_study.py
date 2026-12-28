"""Recover the city rig on accepted full-density source copies, body only.

The accepted pre-campaign low-poly display proxies are not available as
editable meshes. The live pages are the baseline. Reconstructions are held
as private studies. They are never packed over the existing game pages.
"""
from pathlib import Path
import argparse
import hashlib
import json
import sys
import time

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'city'))
from rig_city import Actor
from camera_city import Camera
from independent import CITY,atlas,compare,summary
from rigid_source import Source,check_rigid,transform,fingerprint
from native_body import verify


def camera(source,ppm):
    cam=Camera.__new__(Camera)
    cam.name=source.name
    cam.ppm=ppm
    cam.v,cam.f,cam.uv=source.v,source.faces,source.uv
    im=Image.open(source.albedo).convert('RGBA')
    if ppm<=400:im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
    cam.tex=np.array(im)
    cam.n=1752 if ppm>200 else 1056
    cam.space=np.empty((6,cam.n,cam.n,4),'uint8')
    return cam


def connect(s,reach):
    f=s.faces
    g=s.keep[f]
    cut=f[g.any(axis=1)&~g.all(axis=1)]
    a,b=np.stack([cut.ravel(),np.roll(cut,1,axis=1).ravel()])
    inside=s.keep[a]&~s.keep[b]
    a,b=a[inside],b[inside]
    dist=cKDTree(s.v[np.unique(b)]).query(s.v[s.body],distance_upper_bound=reach)[0]
    collar=np.flatnonzero(dist<reach)
    t=1-dist[collar]/reach
    return collar,(t*t*(3-2*t))[:,None],(a,b)


def verify_pose(s,full,m,seam):
    a,b=seam
    e=np.abs(np.linalg.norm(full[a]-full[b],axis=1)-
             np.linalg.norm(s.v[a].astype('d')-s.v[b],axis=1))
    stats=dict(local=s.audit(full,m),raster=s.audit(full.astype('f'),m,raster=True),
               matrix=m.tolist(),border=float(e.max()),floor=float(full[:,2].min()),
               height=float(np.ptp(full[:,2])))
    if stats['border']>1e-10:raise ValueError('Open seam')
    return stats


def source(root,actor):
    profile=root/'masters/originals'/(actor+'.json')
    digest=json.loads(profile.read_text())['sha256']
    verify(profile.with_suffix('.blend'),digest)
    return Source(root/'tmp/native'/actor,digest)


class City(Actor):
    def __init__(self,root,name,*,model=None):
        self.name=CITY[name]
        s=self.actor=source(root,name) if model is None else model
        if s.name!=name:raise ValueError("Mismatched city model")
        self.v=s.v[s.body].astype('d')
        self.v[:,2]-=self.v[:,2].min()
        f=s.faces[~s.keep[s.faces].any(1)]
        ids=np.full(len(s.v),-1,'i')
        ids[s.body]=np.arange(len(self.v))
        self.f=ids[f]
        if self.f.min()<0:raise ValueError('Head vertex entered the body')
        self.bind_body(self.name)
        base=np.diag([-1.,-1.,1.,1.])
        base[:3,3]=self.rest[0]-base[:3,:3]@s.v[s.body[0]]
        if abs(transform(s.v[s.body],base)-self.rest).max()>1e-12:
            raise ValueError('Unexpected neutral change')
        self.base=check_rigid(base)
        self.collar,self.mix,self.seam=connect(s,.06)
        self.soles=[np.flatnonzero(mask&(self.rest[:,2]<.021)) for mask in self.feet]
        if not all(len(idx)>0 for idx in self.soles):raise ValueError('Missing sole')

    def skin(self,transforms):
        body=super().skin(transforms)
        motion=np.tile(np.eye(4),(len(transforms),1,1))
        for M,(R,p),rest in zip(motion,transforms,self.bind):
            M[:3,:3]=R
            M[:3,3]=p-R@rest
            check_rigid(M)
        self.motion=motion
        j=self.collar
        body[j]+=self.mix*(transform(self.rest[j],motion[2])-body[j])
        v=self.actor.assemble(body,motion[2]@self.base)
        self.origin=v[0]
        return v

    def study(self,k,i):
        full,prop,angle=self.pose(k.lower(),i)
        s=self.actor
        self.motion[:,:3,3]+=full[0]-self.origin
        row=verify_pose(s,full,self.motion[2]@self.base,self.seam)
        row['feet']=[dict(sole=full[s.body[idx]].mean(0).tolist(),
                          floor=float(full[s.body[idx],2].min())) for idx in self.soles]
        if prop is not None:
            from props import model
            vertices,faces,color=model('pistol')
            if np.max(abs(np.linalg.norm(prop[0]-prop[0][0],axis=1)-
                          np.linalg.norm(vertices-vertices[0],axis=1)))>1e-6:
                raise ValueError('Altered sidearm')
            row['pistol']=hashlib.sha256(b''.join(x.tobytes() for x in (vertices,faces,color))).hexdigest()
        return full,prop,angle,row


def save_views(cam,out,k,i,full,prop,angle):
    views=[]
    for d,pair in enumerate(cam.render(full,angle,prop)):
        view=[]
        for layer,(im,x,y) in enumerate(pair):
            path=k+'-%02d-%d-%d.png'%(i,d,layer)
            im.save(out/path,compress_level=2)
            view.append([path,*im.size,x,y])
        views.append(view)
    return views


def body_replay(root,stage,actor,trial):
    t=time.monotonic()
    game=Path(__file__).resolve().parents[2]
    rig=City(root,actor)
    s=rig.actor
    print(actor,'ready',len(s.body),len(s.head),round(time.monotonic()-t,1),flush=True)
    out=root/'bakes'/stage/actor
    controls=root/'masters'/stage/actor
    for folder in [out,controls]:folder.mkdir(parents=True,exist_ok=True)
    cam=camera(s,153)
    report=dict(**s.manifest(),ppm=153,base=rig.base.tolist(),bind=rig.bind.tolist(),
                weights_body=fingerprint(rig.w),clips={},status='review only')
    model={}
    for k,frames in atlas(game,actor)[1].items():
        name=k.title()
        rows=report['clips'][name]=[]
        keys=[]
        if trial and k not in ('walk','fall','shoot'):continue
        for i in ([0,len(frames)-1] if trial else range(len(frames))):
            full,prop,angle,row=rig.study(name,i)
            row.update(key=i,tilt=angle,views=save_views(cam,out,name,i,full,prop,angle))
            keys.append(rig.motion)
            rows.append(row)
            print(actor,name,i,round(row['height'],5),round(time.monotonic()-t,1),flush=True)
        model[name]=np.stack(keys)
    s.assert_intact()
    np.savez(controls/'controls.npz',**model)
    (out/'report.json').write_text(json.dumps(report,indent=1)+'\n')
    if not trial:
        registered=compare(out,*atlas(game,actor),report)
        stats=summary(registered)
        print('overlap',actor,{k:round(v['minimum'],4) for k,v in stats.items()})
        (out/'comparison.json').write_text(json.dumps(dict(comparison=stats,frames=registered),indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('actor',choices=['Primitive','PrimitiveFemale','LongHair'])
    p.add_argument('--trial',action='store_true')
    body_replay(**vars(p.parse_args()))
