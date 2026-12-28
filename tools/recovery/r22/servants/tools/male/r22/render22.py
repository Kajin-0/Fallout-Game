"""One geometry path for diagnostics, contact sheets, runtime cells and masks."""
import ctypes as C
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial import cKDTree
import damage, props, bake
from motion22 import *
from bake import ptr
import weapons22
def equipment(q,old=False):
    if q.prop is None or old:return props.equipment(q,comparison=old)
    return weapons22.place(*q.prop)
def f32(v):return np.ascontiguousarray(v,np.float32)
def i32(v):return np.ascontiguousarray(v,np.int32)
def matrix(q,x,base=None):
    return x.matrix(q)@q.bind if base is None else base@q.bind
def reconstruct(q,v,w):
    r=q.matrices()@q.bind
    t=(w@r[:,:3].reshape(20,12)).reshape(-1,3,4)
    return np.einsum('ijk,ik->ij',t[:,:,:3],v)+t[:,:,3]
class Geometry:
    def __init__(self,q,old=False):
        self.q=q;self.pieces={}
        self.old=old
    def pose(self,x):
        q=x.apply(self.q)
        self.complete=body=q.deform()
        f,uv=q.faces,q.uv
        added=[]
        if q.blood:
            k,i=q.blood
            mode='Entry' if k=='Chest' and i<4 else k
            if mode not in self.pieces:
                # Freeze the authored breach in the original registration.
                w=q.w;q.w=getattr(q,'input_weights',w)
                try:piece=damage.make(q,mode)
                finally:q.w=w
                d,idx=cKDTree(q.v).query(piece['v'])
                eq=d<1e-7
                same=eq&(abs(piece['w']-getattr(q,'input_weights',w)[idx]).max(1)<1.e-6)
                self.pieces[mode]=piece,same,idx
            piece,same,idx=self.pieces[mode]
            extra=reconstruct(q,piece['v'],piece['w'])
            extra[same]=body[idx[same]]
            body=extra;f,uv=piece['f'],piece['uv'];added=[piece['c']]
        h,t,hc=hands.combine(q)
        colors=added+[hc]
        self.body=f32(body);self.bodyfaces=f;self.hand=f32(h);self.ht=t
        f=np.vstack([f,t+len(body)]);v=np.vstack([body,h])
        self.preprop=len(f);self.item=None
        if q.prop is not None or q.blood:
            g,u,c=equipment(q,self.old)
            if len(u):
                self.item=g,u,c
                colors.append(c);f=np.vstack([f,u+len(v)]);v=np.vstack([v,g])
        self.f=i32(f);self.colors=np.ascontiguousarray(np.vstack(colors),np.uint8)
        self.v=f32(v);self.uv=f32(uv)
        self.cam,self.proj=basis(x.elev)
        return self
class Painter(Geometry):
    def __init__(self,q,old=False,side=1620):
        super().__init__(q,old)
        self.tex=bake.Baker(q).tex
        self.side=side;self.space=np.empty((6,side*side,4),'uint8')
    def images(self,ppm=None,ss=2,material=None):
        q=self.q;ppm=ppm or (191.25 if q.name=='Vault' else q.ppm*.75)
        dim=np.zeros((6,4),'i')
        v,f,uv,c=self.v,self.f,self.uv,self.colors
        tex=self.tex if material is None else material
        assert len(c)+len(uv)==len(f)
        bake.lib.render(ptr(v),len(v),ptr(f),len(f),ptr(uv),len(uv),ptr(c),ptr(tex),
            tex.shape[1],tex.shape[1] if q.name=='Vault' else tex.shape[0],
            ptr(self.cam),C.c_float(ppm*ss),self.side,0,ptr(dim),ptr(self.space),
            8 if q.name=='Vault' else int(q.name in ('T51b','Metal')),C.c_float(.801 if q.power else 1.))
        result=[]
        for j,(w,h,x,y) in enumerate(dim.tolist()):
            assert 1<w<=self.side and 1<h<=self.side,(q.name,q.tag,j,w,h)
            im=Image.fromarray(self.space[j,:w*h].reshape(h,w,4))
            if ss>1:
                assert not (w%ss or h%ss or x%ss or y%ss)
                im=im.resize((w//ss,h//ss),Image.Resampling.LANCZOS)
            else:im=im.copy()
            result.append((im,x//ss,y//ss))
        return result
    def render(self,x,ppm=None,ss=2):
        return self.pose(x).images(ppm,ss)

@lru_cache(None)
def font(s=17,bold=False):
    return ImageFont.truetype('DejaVuSans'+('-Bold' if bold else '')+'.ttf',s)
angles=['NE','E','SE','SW','W','NW']
def paste(canvas,cell,cx,cy,scale=1):
    im,x,y=cell
    if scale!=1:im=im.resize(tuple(round(n*scale) for n in im.size),Image.Resampling.LANCZOS)
    canvas.paste(im,(round(cx-x*scale),round(cy-y*scale)),im)
def compare(banks,specs,out,ppm=206,cols=3):
    w,h=round(ppm*1.34),round(ppm*2.12)
    rows=(len(specs)+cols-1)//cols
    frame=Image.new('RGB',(len(banks)*cols*w,rows*h),'#292a2c')
    draw=ImageDraw.Draw(frame)
    for j,(k,d) in enumerate(specs):
        for a,(ver,p,b) in enumerate(banks):
            top=j//cols*h;left=(len(banks)*(j%cols)+a)*w
            draw.rectangle((left,top,left+w-1,top+h-1),('#47443e','#4e4a44')[(j+j//cols)%2])
            ks=key(b,k)
            cell=p.render(ks,ppm)[d]
            im,ox,oy=cell
            cx=left+w//2+int(np.clip(ox-im.width//2,-.16*w,.16*w))
            cy=top+h-int(.14*h)
            if im.width>w-4 or im.height>h-35:
                scale=min((w-4)/im.width,(h-35)/im.height)
            else:scale=1
            cx=max(left+2+ox*scale,min(cx,left+w-2-(im.width-ox)*scale))
            cy=max(top+33+oy*scale,min(cy,top+h-2-(im.height-oy)*scale))
            paste(frame,cell,cx,cy,scale)
            draw.text((left+8,top+6),ver+' · '+k.replace('huntingRifle','rifle')+' · '+angles[d],font=font(14,True),fill='#f7e3b6')
    frame.save(out,quality=96,subsampling=0)
