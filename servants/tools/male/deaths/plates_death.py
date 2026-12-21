"""Bake with the production Vault material stack and six registered cameras."""
from bake import Baker,ptr,lib,C
from camera5 import basis
from plume import vent
from takes import Take,LENGTH
from rig import O
from PIL import Image,ImageFilter,ImageDraw
import numpy as np

class Plates:
    def __init__(self,q,density=191.25):
        self.b=Baker(q)
        self.ppm=density
        self.n=1728 if density>140 else 1088
        self.space=np.empty((6,self.n,self.n,4),'uint8')
    def render(self,m,elev):
        views=basis(elev)[0]
        tex=self.b.tex
        rect=np.zeros((6,4),'i')
        lib.render(ptr(m.v),len(m.v),ptr(m.f),len(m.f),ptr(m.uv),len(m.uv),
                   ptr(m.c),ptr(tex),tex.shape[1],tex.shape[1],ptr(views),
                   C.c_float(self.ppm*2),self.n,0,ptr(rect),ptr(self.space),8,C.c_float(1))
        out=[]
        for d,(w,h,x,y) in enumerate(rect.tolist()):
            assert 8<w<self.n and 8<h<self.n,(w,h)
            im=Image.fromarray(self.space[d].reshape(-1,4)[:w*h].reshape(h,w,4))
            im=im.resize((w//2,h//2),Image.Resampling.LANCZOS)
            out.append((im,x//2,y//2))
        return out
    def shadows(self,m,elev):
        n=480;ppm=127.5*.58
        im=np.zeros((6,n,n,4),'uint8')
        lib.layer(ptr(m.v),len(m.v),ptr(m.f),len(m.f),len(m.f),
                  ptr(basis(elev)[0]),C.c_float(ppm),n,ptr(im),None,C.c_float(0))
        out=[]
        for layer in im:
            a=Image.fromarray(layer)
            x,y,r,b=a.getchannel('A').getbbox()
            assert min(x,y,n-r,n-b)>3
            x-=3;y-=3
            im=a.crop((x,y,r+3,b+3)).filter(ImageFilter.GaussianBlur(.82))
            out.append((im,n//2-x,n//2-y))
        return out

def stamp(dst,record,x,y,scale):
    im,u,v=record
    if scale!=1:im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
    dst.paste(im,(x-round(u*scale),y-round(v*scale)),im)

def preview():
    bake=None
    for name,count in LENGTH.items():
        take=Take(name)
        if bake is None:bake=Plates(take.q,124)
        grid=Image.new('RGB',(480*6,428*4),'#343431')
        sides=Image.new('RGB',(480*6,428*5),'#343431')
        phases=[0,3,7,14,20] if name=='Ripped' else [1,3,6,10,18]
        for i in range(count):
            m,main,head,mat,e=take.frame(i)
            cells=vent(take,i,m,e,bake.render(m,e),bake.ppm);sh=bake.shadows(main,e)
            for d in range(6):
                tile=Image.new('RGB',(478,426),'#656059')
                stamp(tile,sh[d],240,294,110/(127.5*.58))
                stamp(tile,cells[d],240,294,110/124)
                ImageDraw.Draw(tile).text((5,4),str(i))
                if d==5:grid.paste(tile,(i%6*480,i//6*428))
                if i in phases:sides.paste(tile,(d*480,phases.index(i)*428))
        grid.save(O/(name+'.jpg'),quality=92)
        sides.save(O/(name+'6.jpg'),quality=93)
        print(name,'ready',flush=True)
if __name__=='__main__':preview()
