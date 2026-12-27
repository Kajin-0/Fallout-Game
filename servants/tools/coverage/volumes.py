"""Depth-tested fire and short discharges in the six registered cameras.

The medium uses real coordinates in metres. Fire rises from a fixed set
of body landmarks. No image of the source or of a previous cel is warped.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from camera5 import basis
from plume import raster
from bake import ptr

CORE=(255,241,164)
AMBER=(251,158,30)
RUST=(193,58,11)
COAL=(79,51,37)
IVORY=(255,244,226)
VIOLET=(188,53,188)
BONE=(249,216,113)
CODE=[Path(__file__),*[Path(__file__).parents[1]/'fidelity'/('plume.'+ext) for ext in ['py','cpp']]]


def medium(full,cloud,ppm,el,width=5.5):
    cloud=np.ascontiguousarray(cloud,dtype='f')
    assert cloud.ndim==2 and cloud.shape[1]==8 and np.isfinite(cloud).all()
    assert (cloud[:,3]>0).all()
    size=int(np.ceil(ppm*width*2/16))*16
    pixels=np.zeros((6,size,size,4),'uint8')
    v,f=full.v,full.f
    cams=basis(el)[0]
    assert v.dtype==cams.dtype==np.float32 and f.dtype==np.int32
    raster()(ptr(v),len(v),ptr(f),len(f),ptr(cams),2*ppm,size,ptr(pixels),ptr(cloud),len(cloud))
    for frame in pixels:
        im=Image.fromarray(frame)
        box=im.getchannel('A').getbbox()
        if box is None:
            yield None
            continue
        l,t,r,b=box
        if min(l,t,size-r,size-b)<7:raise ValueError(('Truncated effect',box,size))
        l,t,r,b=l//2*2-4,t//2*2-4,r//2*2+6,b//2*2+6
        im=im.crop((l,t,r,b)).resize(((r-l)//2,(b-t)//2),Image.Resampling.LANCZOS)
        yield im,(size//2-l)//2,(size//2-t)//2


def merge(views,overlay):
    result=[]
    for base,fx in zip(views,overlay,strict=True):
        if fx is None:
            result.append(base)
            continue
        (a,x,y),(b,u,v)=base,fx
        dx=max(x,u);dy=max(y,v)
        w=dx+max(a.width-x,b.width-u)
        h=dy+max(a.height-y,b.height-v)
        im=Image.new('RGBA',(w,h))
        im.alpha_composite(a,(dx-x,dy-y))
        im.alpha_composite(b,(dx-u,dy-v))
        result.append((im,dx,dy))
    return result


class Cloud:
    def __init__(self,seed):
        self.random=np.random.default_rng(seed)
        self.items=[]

    def dot(self,p,r,c,alpha=1.):
        if r>0 and alpha>0:self.items.append([*p,float(r),min(1.,alpha),*c])

    def flame(self,p,drift,height,radius,phase,muted=False,skip=0):
        # A tongue tapers around its centreline. Its bright interior
        # ends before the darker thread reaches the top.
        for u in np.linspace(skip,1.,max(5,int((1.-skip)*height/(radius*.22)))):
            q=p+u*drift+np.array([.46*radius*np.sin(5.2*u+phase),
                                  .22*radius*np.cos(8.6*u-phase),height*u])
            r=radius*(1-.77*u)*(.92+.15*np.sin(16*u+phase))
            self.dot(q,r*1.16,COAL if muted else RUST,.22)
            self.dot(q,r,(212,134,57) if muted else AMBER,.62)
            if u<.63:self.dot(q,r*(.76-u*.51),CORE,.63)
            if u>.59 and self.random.random()<.14:
                self.dot(q+[0,0,.02],.014,CORE,.67)

    def fire(self,p,frame,quiet=False):
        rng=self.random
        points=[1,1,1,1,1,1,0,0,2,2,4,5,6,8,9,10,12,13,16,17]
        for j in points:
            radius=rng.uniform(.056,.118) if j<5 else rng.uniform(.032,.064)
            height=rng.uniform(.31,.75) if j<5 else rng.uniform(.14,.47)
            drift=np.array([rng.normal(0,.11),-.153+rng.normal(0,.08),0.])
            point=p[j]+rng.uniform(-1,1,3)*([.16,.117,.065] if j<5 else [.065,.061,.077])
            if quiet:
                if frame>2 and j>10:continue
                if frame>3 and j>3:continue
                if frame>4 and rng.random()>.45:continue
                if frame>2:point[2]+=min(.18,(frame-2)*.058)
                radius*=max(.26,1-frame*.128)
            self.flame(point,drift,height,radius,rng.random()*6.28,quiet,max(0,(frame-1)*.144) if quiet else 0)
        for _ in range(65 if not quiet else max(6,54-9*frame)):
            offset=rng.normal([0,-.11,.45],[.29,.19,.215])
            self.dot(p[1]+offset,rng.uniform(.007,.028),AMBER if rng.random()<.56 else CORE,rng.uniform(.5,1.))

    def arc(self,a,b,color,w,seed):
        N=max(4,int(np.linalg.norm(b-a)/.034))
        rng=np.random.default_rng(seed)
        mid=a
        for i in range(1,N+1):
            end=a+(b-a)*(i/N)
            if i<N:end+=rng.normal(0,.021,3)
            for q in np.linspace(mid,end,1+int(np.linalg.norm(end-mid)/.009)):
                self.dot(q,w*3.4,color,.28)
                self.dot(q,w*1.3,color,.88)
                self.dot(q,w*.69,IVORY,.97)
            mid=end

    def electric(self,p,i,coat,bone=False):
        rng=self.random
        if coat:
            # Each exposed shoulder, hand and leg carries a separate contact.
            for j,(a,b) in enumerate([(0,1),(1,2),(5,6),(6,7),(9,10),(10,11),
                                      (12,13),(13,14),(16,17),(17,18)]):
                for q in np.linspace(p[a],p[b],14):
                    self.dot(q,.25 if a in (0,1) else .116,VIOLET,.34)
                if i%2==0:
                    delta=rng.normal([0,.085,0],[.037,.034,.034])
                    self.arc(p[a]+delta,p[b]+delta,VIOLET,.016,j+81)
        if bone:
            # The flash travels from chest to the feet on the second strip.
            j=[1,1,2,2,1,0,3,3,3,3][min(i,9)]
            where=p[j]+[0,.106,0]
            if i<8:
                self.dot(where,.33,BONE,.34)
                self.dot(where,.19,IVORY,.68)
                for k in range(8):
                    self.arc(where,where+rng.normal(0,.185,3),BONE,.012,971+k+i)
            if 6<=i<11:
                for foot in [14,18]:
                    self.arc(p[foot]+[.26,-.08,-.073],p[foot]+[-.32,.09,-.08],BONE,.012,foot+i)
