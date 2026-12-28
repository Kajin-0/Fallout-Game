"""Exact surface visibility for the Original and composited identities.

The Original is baked in full. A small restore tile retains what is actually
behind the head, including fingers, the stock and cloth. The other looks each
have their own foreground runs from their own fitted head depth. There are no
colour-derived erasures over moving garments.
"""
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
import os,sys,struct
import numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter
from render22 import *
import bank22 as bank
from faces22 import pivot
from model import surface
from masks import material
COLORS=np.array([[208,150,113],[119,72,51],[196,141,103],[157,98,68]])
DONOR={'Vault':[179,121,85],'Jacket':[184,139,108],'Leather':[183,133,97],
       'Metal':[187,135,98],'Peasant':[170,119,85],'Combat':[184,135,105]}
OFFSET={'Vault':[0,0,0],'Metal':[.006,.011,.001],'Leather':[0,.012,0],
        'Jacket':[0,-.009,.007],'Peasant':[0,.024,.006]}
PINNED={'Combat','T51b'}
def classify(q):
    # One label per source triangle. Never infer a tintable area from the
    # final screen colour of a glove, gun, trouser or foreground object.
    x,y,z=q.v[q.faces].mean(1).T
    label=np.zeros(len(x),'u1')
    if q.name=='T51b':return label
    if q.name=='Vault':
        mk=np.asarray(Image.open(O/'vault-material.png'))
        u,v=q.uv.mean(1).T
        code=mk[((1-v)*4095).astype(int),(u*4095).astype(int)]
        head=(abs(x)<.117)&(y>-.133)&(z>1.56-.26*np.clip(y,-.098,.047))
        label[(code==70)&(z>1.414)&(abs(x)<.101)]=2
        label[head&((code==70)|(code==40)|(z>1.587))]=1
        from exposure22 import surround
        return surround(q,label)
    a=material(q)
    if q.name!='Combat':
        label[a==1]=1
    else:
        label[a==1]=2
    label[a==2]=2
    label[(a==3)|(a==4)]=3
    label[a==8]=8
    from exposure22 import refine,surround
    label=refine(q,label)
    return surround(q,label) if q.name in ('Leather','Metal','Jacket') else label
def as_image(a):return Image.fromarray(np.ascontiguousarray(a))
def rect(a):
    y,x=np.nonzero(a)
    if not len(x):return (0,0,0,0)
    return int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1
def rle(mask,x=0,y=0):
    i,j=np.nonzero(np.diff(np.pad(mask.astype('i1'),((0,0),(1,1))),axis=1))
    return np.stack([j[::2]+x,i[::2]+y,j[1::2]-j[::2]],1).astype('<u2')
def counts(a):
    return struct.pack('<H',len(a))+a.tobytes()
def transform(view,cx,cy,ppm,z,part,base,ss):
    """Orthographic sample into the actual camera crop, at render supersampling."""
    img,d=bank.split(view)
    h,w=z.shape
    scale=bank.PPM/(ppm*ss)
    tx=bank.H*.5-cx*ss*scale
    ty=bank.H*.5-cy*ss*scale
    a=np.array(img.transform((w,h),Image.Transform.AFFINE,(scale,0.,tx,0.,scale,ty),
                            resample=Image.Resampling.BILINEAR))
    u=np.clip(((np.arange(w)+.5)*scale+tx).astype('i'),0,bank.H-1)
    v=np.clip(((np.arange(h)+.5)*scale+ty).astype('i'),0,bank.H-1)
    dist=d[np.ix_(v,u)]
    # A collar line or a hand which is nearer than the actual visible skin
    # obscures only that look. The throat is an overlap, not a hard cut.
    visible=a[:,:,3]>1
    infront=(z+np.where(part==2,-.002,.001)>dist)&(z>-.5)&visible
    a[infront,3]=0
    shape=(h//ss,ss,w//ss,ss)
    area=visible.reshape(shape).sum((1,3))
    cover=infront.reshape(shape).sum((1,3))
    near=(cover>0)&(cover*2>=area)
    return a,near
@dataclass
class Cell:
    img:Image.Image
    ox:int
    oy:int
    angle:int
    center:tuple
    ppm:float
    erase:tuple
    restore:tuple
    near:list
    exposed:np.ndarray
    sample:object=None
    def raw(self):return self.img,self.ox,self.oy
    def span(self,under):
        # All source coordinates are precise to 1/16 px, density to 1/4 ppm.
        # Unsigned offsets on page, signed centers for poses near page edges.
        x,y=self.center
        l,t,r,b=self.erase
        data=bytearray(struct.pack('<hhH4H',round(x*16),round(y*16),round(self.ppm*4),l,t,r-l,b-t))
        data.extend(struct.pack('<7H',*under))
        data.extend(counts(self.exposed))
        # Restrict the restore to actual changes made by the donor head.
        # A decoded WebP rectangle is not necessarily identical to the
        # foreground sleeve, even when its original RGB was identical.
        hidden=Image.new('RGBA',(r-l,b-t))
        if self.restore:
            a,u,v=self.restore
            hidden.paste(getattr(a,'im',a) if not isinstance(a,Image.Image) else a,(u-l,v-t))
        if r>l:
            changed=np.any(np.asarray(hidden)!=np.asarray(self.img.crop(self.erase)),axis=2)
            data.extend(counts(rle(changed,l,t)))
        else:data.extend(struct.pack('<H',0))
        # Deduplicate the four masks when nothing occludes the head.
        stream=[]
        for a in self.near:
            c=counts(a)
            if c not in stream:stream.append(c)
            data.append(stream.index(c))
        return bytes(data)+b''.join(stream)
    def samplelook(self,idx,name):
        if idx==4 or name=='T51b':return self.raw()
        base=self.img.copy()
        l,t,r,b=self.erase
        if r>l:
            base.paste((0,0,0,0),(l,t,r,b))
            if self.restore:
                im,x,y=self.restore;base.paste(im,(x,y))
        a=np.array(base,dtype='i')
        boost=COLORS[idx]-DONOR[name]
        mask=np.zeros(a.shape[:2],bool)
        for x,y,n in self.exposed:mask[y,x:x+n]=True
        value=a[:,:,:3][mask]
        lit=np.where(boost<=0,value*(1+boost/np.array(DONOR[name])),
                     value+(255-value)*boost/(255-np.array(DONOR[name])))
        a[:,:,:3][mask]=lit.astype('i')
        base=as_image(np.clip(a,0,255).astype('u1'))
        if self.sample:
            x,y,patches=self.sample
            base.alpha_composite(patches[idx],(x,y))
        return base,self.ox,self.oy
class Library:
    def __init__(self,name,live=False):
        self.name=name;self.live=live
        if name not in PINNED:
            self.index=read(bank.cache_dir()/(name+'.json'))
            self.f=[]
            for i in range(5):
                p=bank.cache_dir()/f'head{i}.txt'
                n=int(p.read_text().split()[1]) if p.exists() else 0
                self.f.append((n,bank.readhead(i) if n else None))
    @lru_cache(None)
    def direct(self,i):return bank.head(i)
    @lru_cache(320)
    def fetch(self,i,j):
        n,table=self.f[i]
        if j<n:return table[j]
        assert self.live,(self.name,i,j,n)
        return bank.render(self.direct(i),np.load(bank.cache_dir()/'views.npy')[j],
                           np.load(bank.cache_dir()/'nod.npy')[j,i] if i<4 else 0.)
    def get(self,x,d):
        if self.name in PINNED:return 0,None
        i=self.index[x.label][d]
        return i,[self.fetch(j,i) for j in range(5)]
class Actor(Painter):
    def __init__(self,q,live=False,side=1100):
        super().__init__(q,side=side)
        self.lib=Library(q.name,live)
        self.indices=np.empty((6,side*side),'i')
        self.depth=np.empty((6,side*side),'f')
        self.flags=classify(q)
        self.wounds={}
    def labels(self):
        q=self.q
        m=self.flags
        if q.blood:
            k,i=q.blood
            kind='Entry' if k=='Chest' and i<4 else k
            if kind not in self.wounds:
                piece,same,idx=self.pieces[kind]
                order={tuple(f):l for f,l in zip(q.faces,self.flags)}
                self.wounds[kind]=np.array([order[tuple(face)] for face in idx[piece['f'][:len(piece['uv'])]]],dtype='u1')
            m=self.wounds[kind]
        flags=np.zeros(len(self.f)+1,'u1')
        flags[:len(m)]=m
        flags[len(self.bodyfaces):self.preprop]=5 if q.name in ('Vault','Metal','Peasant') else 6
        flags[self.preprop:-1]=7
        flags[-1]=255
        return flags
    def cells(self,x,ppm=None,ss=2,rows=range(6),sample=False):
        self.pose(x)
        q=self.q
        v,f,uv,c,tex=self.v,self.f,self.uv,self.colors,self.tex
        assert len(c)+len(uv)==len(f)
        flags=self.labels()
        dim=np.zeros((6,4),'i')
        hidden=np.ascontiguousarray(flags==1,dtype='uint8')
        ppm=ppm or (191.25 if q.name=='Vault' else q.ppm*.75)
        bake.lib.renderPass(ptr(v),len(v),ptr(f),len(f),ptr(uv),len(uv),ptr(c),ptr(tex),
            tex.shape[1],tex.shape[1] if q.name=='Vault' else tex.shape[0],
            ptr(self.cam),C.c_float(ppm*ss),self.side,0,ptr(dim),ptr(self.space),
            8 if q.name=='Vault' else int(q.name in ('T51b','Metal')),C.c_float(.801 if q.power else 1.),
            ptr(hidden),ptr(self.indices),ptr(self.depth))
        world,view,t=bank.directions(q,x)
        # Diffuse occlusion under the skull on the retained throat, prior
        # to raster reconstruction. Use articulated triangle positions in
        # head space so this follows the jaw when looking up or down.
        amount={'Jacket':.219,'Leather':.167,'Metal':.154}.get(q.name,0.)
        if amount:
            from cloth22 import ramp
            throat=np.flatnonzero(flags==2)
            p=v[f[throat]].mean(1)
            u=(p-t[:3,3])@t[:3,:3]-OFFSET.get(q.name,0.)
            shadow=ramp(u[:,2],1.492,1.57)*ramp(abs(u[:,0]),.135,.071)
            light=np.ones(len(flags),'f')
            light[throat]=1.-amount*shadow
            for line,index,(width,height,*_)in zip(self.space,self.indices,dim):
                k=width*height
                a=line[:k,:3]
                mask=flags[index[:k]]==2
                a[mask]=np.rint(a[mask]*light[index[:k][mask],None])
        loc=t[:3,:3]@(np.array(pivot)+OFFSET.get(q.name,0))+t[:3,3]
        result=[]
        for d in rows:
            w,h,ox,oy=dim[d].tolist()
            assert max(w,h)<=self.side and not (w%ss or h%ss or ox%ss or oy%ss)
            img=as_image(self.space[d,:w*h].reshape(h,w,4))
            ids=self.indices[d,:w*h].reshape(h,w)
            part=flags[ids]
            depth=self.depth[d,:w*h].reshape(h,w)
            assert not np.any(part==1)
            ww,hh=w//ss,h//ss
            img0=img.resize((ww,hh),Image.Resampling.LANCZOS)
            # Tint only fully owned samples of exposed skin. Preserve mixed
            # pixels on the boundaries of fabric, weapons, legs and gloves.
            bare=((part==2)|(part==3)|(part==5))
            if q.name!='Vault':
                r,g,b,a=np.asarray(img,dtype='i2').transpose(2,0,1)
                bare&=(r>g+7)&(g>b)&(r>b*1.13)&(r>34)
                if q.name=='Combat':bare&=part==2
            mask=bare.reshape(hh,ss,ww,ss).all((1,3))
            aindex,views=self.lib.get(x,d)
            cx,cy,cz=world[d]@loc
            cx=cx*ppm+ox/ss;cy=cy*ppm+oy/ss
            rect0=(0,0,0,0);restore=();near=[];test=None
            image=img0
            if views is not None:
                # The source bounding box is based on all vertices, including
                # the shadow caster. Reserve extra space for thicker hairstyles.
                pad=max(3,int(np.ceil(ppm*.035)))
                box=(ww+pad*2,hh+pad*2)
                ox+=pad*ss;oy+=pad*ss;cx+=pad;cy+=pad
                full=Image.new('RGBA',box);full.paste(img0,(pad,pad))
                mask=np.pad(mask,pad)
                radius=bank.H*.5*ppm/bank.PPM+2
                l=max(0,int(cx-radius));t0=max(0,int(cy-radius))
                r=min(box[0],int(np.ceil(cx+radius)));b=min(box[1],int(np.ceil(cy+radius)))
                rw,rh=r-l,b-t0
                sx=max(0,(l-pad)*ss);sy=max(0,(t0-pad)*ss)
                ex=min(w,(r-pad)*ss);ey=min(h,(b-pad)*ss)
                a0=sx+(pad-l)*ss;b0=sy+(pad-t0)*ss
                cut=np.s_[b0:b0+ey-sy,a0:a0+ex-sx]
                z=np.full((rh*ss,rw*ss),-5.,'f')
                z[cut]=depth[sy:ey,sx:ex]-cz
                label=np.full_like(z,255,'u1')
                label[cut]=part[sy:ey,sx:ex]
                patches=[]
                for j,view0 in enumerate(views):
                    comp,cover=transform(view0,cx-l,cy-t0,ppm,z,label,None,ss)
                    if j==4:
                        fg=as_image(comp)
                        if sample or self.lib.live:
                            assert not np.any(comp[:,[0,-1],3]>96) and not np.any(comp[[0,-1],:,3]>96),(q.name,x.label,d)
                    else:
                        near.append(rle(cover,l,t0))
                        if sample:patches.append(as_image(comp).resize((rw,rh),Image.Resampling.LANCZOS))
                if sample:test=(l,t0,patches)
                original=fg.resize((rw,rh),Image.Resampling.LANCZOS)
                area=original.getchannel('A').point(lambda a:255 if a>2 else 0).getbbox()
                if area:
                    x0,y0,x1,y1=area
                    rect0=max(l+x0-1,0),max(t0+y0-1,0),min(l+x1+1,box[0]),min(t0+y1+1,box[1])
                    under=full.crop(rect0)
                    bounds=under.getbbox()
                    if bounds:restore=under.crop(bounds),rect0[0]+bounds[0],rect0[1]+bounds[1]
                image=full.copy()
                image.alpha_composite(original,(l,t0))
            else:
                cx=cy=0
            cell=Cell(image,ox//ss,oy//ss,aindex,(cx,cy),ppm,rect0,restore,near,rle(mask),test)
            # Sample ownership is also a production diagnostic. This is
            # measured before head placement, independently of RGB.
            cell.weaponPx=float(np.sum(part==7))/(ss*ss) if q.prop is not None else 0.
            cell.handPx=float(np.sum((part==5)|(part==6)))/(ss*ss)
            cell.exposedPx=int(mask.sum())
            result.append(cell)
        return result
