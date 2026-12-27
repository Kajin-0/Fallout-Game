"""Import an approved independent rig, maintaining one rigid head transform.

The rat's archived lower jaw is evidence only. It is never evaluated for
geometry here. This adapter accepts the native rig controls, without a
humanoid remap or an extra pelvis, travel, or grounding correction.
"""
import argparse
import ctypes as C
import hashlib
import json
import os
from pathlib import Path
import sys
import time

import numpy as np
from PIL import Image
from scipy.sparse import csr_matrix
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from rigid_source import Source, transform, fingerprint, check_rigid


TILT = float(np.degrees(np.arcsin(32/(84*np.sin(np.pi/3)))))
PPM = dict(VaultFemale=210, Dog=160, Rat=154)
STRIDE = dict(VaultFemale=dict(Walk=1.76), Dog=dict(Walk=1.76, Run=3.52), Rat=dict(Walk=.72))
FEET = dict(VaultFemale=['boot.L','boot.R'], Dog=['foreL2','hindL3','foreR2','hindR3'])
FEET['Rat'] = FEET['Dog']


def verify(path,sha):
    with path.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=sha:
            raise ValueError('Source failed verification '+path.name)


def guard(name,v,w,names,f):
    # Envelopes reviewed on each registered neutral in world axes. Extend
    # across two full rings for the collar and around the base of the ears.
    x,y,z = v.T
    if name=='VaultFemale':
        g = z>1.614
    elif name=='Dog':
        g = ((y>.58)&(z>.35))|((y>.54)&(z>.67))|(y>.78)
    elif name=='Rat':
        g = ((y>.218)&(z>.138))|((y>.279)&(z>.081))|(y>.368)|(w[:,names.index('jaw')]>0)
    else:
        raise ValueError('Unreviewed guard')
    if np.any((w[:,names.index('head')]>.95)&~g):
        raise ValueError('Missing head support')
    for _ in range(2):
        g[f[g[f].any(axis=1)]]=True
    if not .05<g.mean()<.45:
        raise ValueError('Inspect boundary')
    g.flags.writeable=False
    return g


def rigid(raw,rest_error):
    """Remove roundoff in float32 rest-space matrix products, never scale."""
    if (np.max(abs(raw[:,3]-[0,0,0,1]))>1e-6 or
            np.max(abs(np.linalg.det(raw[:,:3,:3])-1))>1e-5):
        raise ValueError('Invalid pose')
    m=raw.astype('d')
    m[:,:3,:3]=Rotation.from_matrix(raw[:,:3,:3]).as_matrix()
    # The two inherited female sleeve bind frames contain up to 1.73e-5
    # of non-orthogonality. Conjugation can carry this into the pose.
    # No allowance for any new skew or for a non-rigid head.
    if np.any(np.max(abs(m-raw),axis=(1,2))>np.maximum(1e-5,rest_error)):
        raise ValueError('Unsupported nonrigid motion')
    return m


def dual(m):
    q=Rotation.from_matrix(m[:,:3,:3]).as_quat()
    x=m[:,:3,3]
    y=q[:,:3]
    return np.ascontiguousarray(np.c_[q,.5*(q[:,3:]*x+np.cross(x,y)),-.5*(x*y).sum(1)])


class Native(Source):
    def __init__(self,root,name):
        self.name=name
        self.root=Path(root)/'accepted'
        def file(ext):return self.root/(name+ext)
        digest={k:sha for sha,k in (line.split('  ',1) for line in
                (self.root.parent/'NATIVE.sha256').read_text().splitlines())}
        for ext in ['.blend','-bind.json','-bind.npz','-controls.json','-controls.npz','.image']:
            verify(file(ext),digest['accepted/'+name+ext])
        b=json.loads(file('-bind.json').read_text())
        self.profile=b
        self.controls=json.loads(file('-controls.json').read_text())
        if b['sha256']!=self.controls['origin'] or b['sha256']!=digest['accepted/'+name+'.blend']:
            raise ValueError('Different registration')
        self.albedo=file('.image')
        self.names=b['groups']
        if self.controls['names']!=self.names:
            raise ValueError('Group order changed')
        self.meta=dict(sha256=b['sha256'],fingerprint=b['buffers'],maps=b['maps'])
        with np.load(file('-bind.npz')) as data:
            for key in b['buffers']:
                a=np.ascontiguousarray(data[key])
                a.flags.writeable=False
                setattr(self,key,a)
            if data['names'].tolist()!=self.names:raise ValueError('Inconsistent binding')
        self.assert_intact()
        self.base=check_rigid(b['matrix'])
        self.world=transform(self.v,self.base)
        self.keep=guard(name,self.world,self.weights,self.names,self.faces)
        self.head=np.flatnonzero(self.keep)
        self.body=np.flatnonzero(~self.keep)
        self.rest=self.v[self.head].astype('d')
        self.points=np.ascontiguousarray(self.world[self.body])
        for a in (self.body,self.head,self.world,self.rest,self.points):a.flags.writeable=False
        self.h=self.names.index('head')
        self.w=csr_matrix(self.weights[self.body])
        self.total=np.ravel(self.w.sum(axis=1)).astype('d')
        if np.max(abs(self.total-1))>.004:raise ValueError('Unassigned body weights')
        axes=np.array([b['rest'][n] for n in self.names])[:,:3,:3]
        self.rest_error=np.max(abs(axes.transpose(0,2,1)@axes-np.eye(3)),axis=(1,2))
        for j,d in enumerate(self.rest_error):
            if d>1e-5 and (name!='VaultFemale' or not self.names[j].startswith('sleeve.') or d>1.8e-5):
                raise ValueError('Unverified bind axes')
        self.jaw_delta={}
        self.clips={}
        with np.load(file('-controls.npz')) as data:
            for k,raw in data.items():
                if 'jaw' in self.names:
                    j=self.names.index('jaw')
                    if self.w[:,j].nnz:raise ValueError('Check lower jaw')
                    self.jaw_delta[k]=[float(np.max(abs(t[j]-t[self.h]))) for t in raw]
                    # Exclude the archived jaw channel from the playback rig.
                    raw=raw.copy()
                    raw[:,j]=raw[:,self.h]
                self.clips[k]=np.stack([rigid(t,self.rest_error) for t in raw])
        self.feet={}
        for foot in FEET[name]:
            contact=(self.weights[:,self.names.index(foot)]>.95)&(self.world[:,2]<.02)
            if np.any(contact&self.keep) or not contact.any():raise ValueError('Inspect feet')
            self.feet[foot]=np.flatnonzero(contact)
        self.collar()
        self.dq=name!='Rat'
        if self.dq:
            self.lib=C.CDLL(str(Path(os.environ['O'])/'body_skin.so'))
            self.lib.skin_body.argtypes=[C.c_int]+[C.c_void_p]*6
            self.lib.skin_body.restype=C.c_int

    def assert_intact(self):
        for k,sha in self.meta['fingerprint'].items():
            if fingerprint(getattr(self,k))!=sha:raise ValueError('Altered native data')
        img,=[v for v in self.meta['maps'].values() if v['color']=='sRGB']
        verify(self.albedo,img['sha256'])

    def collar(self):
        f=self.faces
        active=self.keep[f]
        mixed=f[active.any(1)&~active.all(1)]
        boundary=np.unique(mixed)
        seeds=boundary[~self.keep[boundary]]
        a,b=np.sort(np.stack([mixed.ravel(),np.roll(mixed,1,axis=1).ravel()]),axis=0)
        i=self.keep[a]!=self.keep[b]
        self.seam=a[i],b[i]
        reach=dict(VaultFemale=.035,Dog=.065,Rat=.032)[self.name]
        dist=cKDTree(self.world[seeds]).query(self.points,distance_upper_bound=reach)[0]
        self.neck=np.flatnonzero(dist<reach)
        t=1-dist[self.neck]/reach
        self.mix=(t*t*(3-2*t))[:,None]

    def skin(self,pose):
        v=self.points
        if not self.dq:
            x=(self.w@pose[:,:3].reshape(len(pose),12)).reshape(-1,3,4)
            return (np.einsum('nij,nj->ni',x[:,:,:3],v)+x[:,:,3])/self.total[:,None]
        out=np.empty_like(v)
        args=(v,self.w.indptr,self.w.indices,self.w.data,dual(pose),out)
        if [a.dtype.char for a in args]!=list('diifdd') or not all(a.flags.c_contiguous for a in args):
            raise ValueError('Non-native sparse input')
        if self.lib.skin_body(len(v),*(a.ctypes.data for a in args)):
            raise ValueError('Invalid blend')
        return out

    def pose(self,pose):
        if 'jaw' in self.names and not np.array_equal(pose[self.names.index('jaw')],pose[self.h]):
            raise ValueError('Forbidden independent jaw motion')
        head=check_rigid(pose[self.h])
        body=self.skin(pose)
        j=self.neck
        body[j]+=self.mix*(transform(self.points[j],head)-body[j])
        m=head@self.base
        full=self.assemble(body,m)
        a,b=self.seam
        e=np.abs(np.linalg.norm(full[a]-full[b],axis=1)-np.linalg.norm(self.world[a]-self.world[b],axis=1))
        samples={}
        for key,idx in self.feet.items():
            samples[key]=dict(sole=full[idx].mean(0).tolist(),floor=float(full[idx,2].min()))
        stats=dict(local=self.audit(full,m),raster=self.audit(full.astype('f'),m,raster=True),
                   matrix=m.tolist(),border=float(e.max()),floor=float(full[:,2].min()),
                   height=float(np.ptp(full[:,2])),feet=samples)
        if stats['border']>1e-10:raise ValueError('Open seam')
        return full,stats

    def camera(self):
        sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'city'))
        from camera_city import Camera
        # No wardrobe changes. Use the unmodified packed sRGB texture.
        cam=Camera.__new__(Camera)
        cam.name=self.name
        cam.ppm=PPM[self.name]
        cam.v,cam.f,cam.uv=self.world,self.faces,self.uv
        im=Image.open(self.albedo).convert('RGBA')
        im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
        cam.tex=np.array(im)
        cam.n=1752 if cam.ppm>200 else 1056
        cam.space=np.empty((6,cam.n,cam.n,4),'uint8')
        return cam


def main():
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('actor',choices=PPM)
    p.add_argument('--render',action='store_true')
    p.add_argument('--clip',nargs='+')
    p.add_argument('--limit',type=int)
    a=p.parse_args()
    s=Native(a.root,a.actor)
    out=a.output/a.actor
    out.mkdir(parents=True,exist_ok=True)
    start=time.monotonic()
    cam=s.camera() if a.render else None
    result=dict(**s.manifest(),controls=s.controls,ppm=PPM[a.actor],stride=STRIDE[a.actor],
                inherited_jaw_delta_excluded=s.jaw_delta,rest_axis_residual=s.rest_error.tolist(),clips={})
    for k,clip in s.clips.items():
        if a.clip and k not in a.clip:continue
        rows=result['clips'][k]=[]
        for i,t in enumerate(clip[:a.limit]):
            full,row=s.pose(t)
            if cam:
                tilt=22.5 if k=='Punch' else TILT
                row['tilt']=tilt
                row['views']=[]
                for d,pair in enumerate(cam.render(full,tilt)):
                    entry=[]
                    for layer,(im,x,y) in enumerate(pair):
                        path=k+'-%02d-%d-%d.png'%(i,d,layer)
                        im.save(out/path,compress_level=2)
                        entry.append([path,*im.size,x,y])
                    row['views'].append(entry)
            rows.append(row)
            print(a.actor,k,i,'%.4f mm'%(row['floor']*1000),'%.2fs'%(time.monotonic()-start),flush=True)
    s.assert_intact()
    (out/'report.json').write_text(json.dumps(result,indent=1)+'\n')


if __name__=='__main__':
    main()
