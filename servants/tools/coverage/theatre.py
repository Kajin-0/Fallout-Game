"""Shared registered six-camera stage for non-destructive character studies.

The complete protected partition is always the first mesh submitted for
rendering. It is never an input to any body effect or fracture operation.
"""
import ctypes as C
import json,sys,os,time
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
from project_rig import LockedRig
from action_bake import pack,receipt,valid
from tracks import digest,encode,file_hash
from bake import Baker,ptr,lib
from banks_io import HEADINGS
from camera5 import basis
from rig import hands
from rigid_source import check_rigid
from body_motion import rigid_matrix
DEATH=Path(__file__).resolve().parents[1]/'male'/'deaths'
sys.path.append(str(DEATH))
from fracture import Part,assemble,solid,transform


def patch(rig,positions,mask,flags=0):
    """Preserve source UVs, connectivity and coordinate values exactly."""
    tri=rig.faces[mask]
    sub,idx=np.unique(tri,return_inverse=True)
    part=Part(positions[sub].copy(),idx.reshape(-1,3).astype('i'),
              rig.uv[mask].copy(),np.empty((0,4),'uint8'),np.full(len(tri),flags,'i'))
    return part,sub


def palm(q,j):
    v,t,c,_=hands.posed(q,j)
    return Part(v,t,np.empty((0,3,2),'f'),c,np.full(len(t),5,'i'))


def move(m,delta):
    return m.moved(m.v+delta)


def aff(delta):
    m=np.eye(4)
    m[:3,3]=delta
    return m


def land(parts):
    dz=-min(part.v[:,2].min() for part in parts)
    return [move(part,[0,0,dz]) for part in parts],float(dz)


class Stage:
    def __init__(self,root,name,scale=1):
        self.q=q=LockedRig(root,name)
        self.b=b=Baker(q)
        self.ppm=b.ppm*scale
        self.textured(q)
        self.native=receipt(q,b)
        self.native.update(scale=scale)
        self.side=1640 if self.ppm>145 else 1200
        self.buf=np.empty((6,self.side,self.side,4),np.uint8)
        self.style=8 if name=='Vault' else int(name in ('T51b','Metal'))
        self.gain=.801 if q.power else 1.

    def textured(self,q):
        self.mask=q.source.keep[q.faces].any(1)
        self.free=~self.mask
        self.face=None
        self.uv=q.uv[self.mask].copy()
        self.head_ids=np.unique(q.faces[self.mask])
        self.local=np.searchsorted(self.head_ids,q.source.head)
        assert np.array_equal(self.head_ids[self.local],q.source.head)
        assert not q.source.keep[q.faces[self.free]].any()

    def partition(self):
        q=self.q
        pos=q.deform()
        mat=rigid_matrix(q.matrices(),q.neutral)[3]
        face,ids=patch(q,pos,self.mask,8)
        assert np.array_equal(ids,self.head_ids)
        return pos,face,mat

    def audit(self,head,placement,quant=False):
        # Verify the exact arrays used on the terminal renderer, including
        # any rigid launch, after the original body rig has been evaluated.
        m=check_rigid(placement)
        assert np.array_equal(head.uv[:len(self.uv)],self.uv)
        assert np.array_equal(self.head_ids[head.f[:len(self.uv)]],self.q.faces[self.mask])
        local=(head.v[self.local]-m[:3,3]) @ m[:3,:3]
        disp=float(np.linalg.norm(local-self.q.source.rest,axis=1).max())
        if disp>(6e-7 if quant else 2e-11):raise ValueError(('Head drift',disp,quant))
        return disp

    def raster(self,mesh,elevation):
        # Color uses the project's own textured material stack. Identity and
        # costumes remain properties of the donor, never of the action.
        b=self.b
        tex=b.tex
        cams=basis(elevation)[0]
        dim=np.zeros((6,4),'i')
        assert len(mesh.f)==len(mesh.c)+len(mesh.uv) and np.isfinite(mesh.v).all()
        assert mesh.f.min()>=0 and mesh.f.max()<len(mesh.v)
        assert mesh.uv.dtype==np.float32 and mesh.c.dtype==np.uint8
        lib.render(ptr(mesh.v),len(mesh.v),ptr(mesh.f),len(mesh.f),ptr(mesh.uv),
                   len(mesh.uv),ptr(mesh.c),ptr(tex),tex.shape[1],
                   tex.shape[1] if self.q.name=='Vault' else tex.shape[0],ptr(cams),
                   C.c_float(self.ppm*2),self.side,0,ptr(dim),ptr(self.buf),self.style,C.c_float(self.gain))
        views=[]
        for d,(w,h,x,y) in enumerate(dim.tolist()):
            assert 2<w<self.side-2 and 2<h<self.side-2,(d,w,h)
            rgba=self.buf[d].reshape(-1,4)[:w*h].reshape(h,w,4)
            im=Image.fromarray(rgba).resize((w//2,h//2),Image.Resampling.LANCZOS)
            assert im.getchannel('A').getbbox()
            views.append((im,x//2,y//2))
        return views

    def shade(self,mesh,elevation):
        n=520
        ppm=getattr(self,"shadow_ppm",min(74.,self.ppm*.58))
        raster=np.zeros((6,n,n,4),'uint8')
        lib.layer(ptr(mesh.v),len(mesh.v),ptr(mesh.f),len(mesh.f),len(mesh.f),
                  ptr(basis(elevation)[0]),C.c_float(ppm),n,ptr(raster),None,C.c_float(0))
        views=[]
        for layer in raster:
            im=Image.fromarray(layer)
            l,t,r,b=im.getchannel('A').getbbox()
            if min(l,t,n-r,n-b)<4:raise ValueError('Shadow outside volume')
            l-=3;t-=3
            views.append((im.crop((l,t,r+3,b+3)).filter(ImageFilter.GaussianBlur(.82)),n//2-l,n//2-t,ppm))
        return views

    def compose(self,head,matrix,body,extras,elev,markers=None):
        # Head triangles go first. Body additions may never address them.
        error=self.audit(head,matrix)
        parts=[head,*body]
        if any(len(p.c) for p in parts):
            main=assemble(parts)
        else:
            # A native costume includes fingers and can be fully textured.
            # The historic assembler assumes additional solid material.
            offset=np.cumsum([0]+[len(p.v) for p in parts[:-1]],dtype=np.int32)
            main=Part(np.vstack([p.v for p in parts]).astype('f'),
                      np.vstack([p.f+k for p,k in zip(parts,offset)]).astype('i'),
                      np.vstack([p.uv for p in parts]),np.empty((0,4),'uint8'),
                      np.concatenate([p.flags for p in parts]))
        full=main if not extras else assemble([main,*extras])
        raster=self.audit(full,matrix,True)
        low=float(full.v[:,2].min())
        sample=dict(local=error,raster=raster,head=matrix.tolist(),lowest=low,elevation=elev,
                    highest=float(full.v[:,2].max()),vertices=len(full.v),events=markers or [])
        return full,main,sample


def frames(stage,scene,indices):
    atlas=[];rows=[];samples=[];poses=[]
    for i in indices:
        full,main,sample=scene.frame(i)
        el=sample['elevation']
        views=stage.raster(full,el)
        if hasattr(scene,'effects'):views=scene.effects(i,full,views,el)
        shadows=stage.shade(main,el)
        layer=[]
        for d,((im,x,y),(sha,u,v,ppm)) in enumerate(zip(views,shadows,strict=True)):
            body=dict(origin=[x,y],ppm=stage.ppm,view=HEADINGS[d])
            ground=dict(origin=[u,v],ppm=ppm)
            body['shadow']=ground
            assert im.getchannel('A').getbbox() and max(im.getchannel('A').getextrema())>40
            atlas.extend([(body,im),(ground,sha)])
            layer.append(body)
        assert len(layer)==6
        rows.append(layer)
        samples.append(dict(sample,frame=i))
        poses.append(scene.matrix.copy())
    return atlas,rows,samples,np.array(poses)


def publish(stage,scene,folder,masters,pick=None):
    """Cache by source, global implementation and per-character controls."""
    start=time.monotonic()
    name=stage.q.name;key=scene.key;stem=key.replace('/','-')
    out=Path(folder)/name;master=Path(masters)/name
    for d in (out,master):d.mkdir(exist_ok=True,parents=True)
    idx=out/(stem+'.json')
    controls=scene.controls()
    impl={p.name:file_hash(p) for p in {Path(__file__),DEATH/'performance.py',DEATH/'fracture.py',*scene.software}}
    indices=pick if pick else list(range(scene.count))
    sig=digest([stage.native,key,controls,impl,indices])
    if valid(idx,sig,out) and (master/(stem+'.npz')).exists():
        print(name,key,'registered cache',flush=True)
        return
    stage.q.metrics.clear()
    scene.prepare()
    atlas,rows,samples,matrices=frames(stage,scene,indices)
    guard=stage.q.audit()
    page=pack(out/(stem+'-'+sig[:12]+'.webp'),atlas,4096)
    local=max(s['local'] for s in samples)
    raster=max(s['raster'] for s in samples)
    lo=min(s['lowest'] for s in samples)
    assert local<1e-10 and raster<6e-7
    data=dict(actor=name,key=key,frames=rows,clock=scene.clock,controls=controls,
              samples=samples,signature=sig,revision=digest([controls,impl]),keys=indices,
              partial=bool(pick),atlas=page,minimum=lo,head_local=local,head_raster=raster,
              verification=stage.native,rig_max=guard['max_local'],software=impl)
    np.savez_compressed(master/(stem+'.npz'),pose=matrices,
                        head=np.array([r['head'] for r in samples]),
                        names=np.array(stage.q.names),neutral=stage.q.neutral,axes=stage.q.zero)
    (master/(stem+'.json')).write_text(encode(dict(controls=controls,clock=scene.clock,samples=samples,
                                                software=impl,guard=guard,source=stage.native))+'\n')
    tmp=idx.with_suffix('.new')
    tmp.write_text(encode(data)+'\n')
    tmp.replace(idx)
    print(name,key,len(indices),'keys',page['bytes'],'bytes',round(lo*1000,3),'mm',
          round(raster*1e6,4),'microns',round(time.monotonic()-start,2),'s',flush=True)
