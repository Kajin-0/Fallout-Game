"""Registered orthographic views using the game's panel lights and ground pass."""
import ctypes as C
import numpy as np
from PIL import Image,ImageFilter
import os,sys
from pathlib import Path
O=Path(os.environ['O'])
lib=C.CDLL(str(O/'plates.so'))
def ptr(x):
    assert x.flags.c_contiguous
    return C.c_void_p(x.ctypes.data)

class Camera:
    def __init__(self,name,ppm=153):
        self.name=name
        self.ppm=ppm
        data=np.load(O/(name+'.npz'))
        self.v=data['v'].copy()
        self.v[:,2]-=self.v[:,2].min()
        self.f=data['faces']
        self.uv=data['uv']
        im=Image.open(O/(name+'.image')).convert('RGBA')
        if ppm<=400:im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
        self.tex=np.array(im)
        if name=="Vault13Female":
            from workwear import canvas
            canvas(self,lib,ptr)
        self.n=3072 if ppm>400 else 1752 if ppm>200 else 1056
        self.space=np.empty((6,self.n,self.n,4),'uint8')

    def render(self,v,tilt=22.5,prop=None,study=False):
        a=np.radians([0,90,180,-90,30,150] if study else [150,90,30,-30,-90,-150])
        el=np.radians(tilt)
        cams=np.stack([np.sin(a)*np.cos(el),np.cos(a)*np.cos(el),np.full(6,np.sin(el))],axis=1).astype('f')
        tex=self.tex
        color=np.empty((0,4),'uint8')
        faces=self.f
        if prop is not None:
            points,tris,color=prop
            faces=np.vstack([faces,tris+len(v)]).astype('i')
            v=np.vstack((v,points))
        v=np.ascontiguousarray(v,'f')
        rect=np.zeros((6,4),'i')
        lib.render(ptr(v),len(v),ptr(faces),len(faces),ptr(self.uv),len(self.uv),ptr(color),
                   ptr(tex),tex.shape[1],tex.shape[0],ptr(cams),C.c_float(self.ppm*2),self.n,0,
                   ptr(rect),ptr(self.space),0,C.c_float(1))
        if self.ppm>400:
            # High-density dialogue view with the full source albedo.
            w,h,x,y=map(int,rect[2])
            assert 0<w<self.n and 0<h<self.n
            im=Image.fromarray(self.space[2].reshape(-1,4)[:w*h].reshape(h,w,4))
            face=Image.new('RGB',(800,880),'#231f19')
            face.paste(im,(400-x,30),im)
            return face.resize((400,440),Image.Resampling.LANCZOS)
        shade=np.zeros((6,440,440,4),'uint8')
        lib.layer(ptr(v),len(v),ptr(faces),len(faces),len(faces),ptr(cams),C.c_float(self.ppm*.5),440,ptr(shade),None,C.c_float(0))
        views=[]
        for d,(w,h,x,y) in enumerate(rect.tolist()):
            assert min(w,h)>10 and max(w,h)<self.n
            im=Image.fromarray(self.space[d].reshape(-1,4)[:w*h].reshape(h,w,4))
            im=im.resize((w//2,h//2),Image.Resampling.LANCZOS)
            shadow=Image.fromarray(shade[d]).filter(ImageFilter.GaussianBlur(.92))
            l,t,r,b=shadow.getchannel('A').getbbox() or (205,205,235,235)
            assert min(l,t,440-r,440-b)>2
            views.append(((im,x//2,y//2),(shadow.crop((l-2,t-2,r+2,b+2)),222-l,222-t)))
        return views

if __name__=='__main__':
    for name in sys.argv[1:]:
        cam=Camera(name,326)
        canv=Image.new('RGB',(1200,664),'#595550')
        for d,((im,x,y),_) in enumerate(cam.render(cam.v,0,study=True)[:4]):
            canv.paste(im,(d*300+150-x,640-y),im)
        canv.save(O/(name+'.jpg'),quality=95)
