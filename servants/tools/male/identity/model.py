import os, ctypes as C, numpy as np, json, sys
from pathlib import Path
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
O=Path(os.environ['O']);Q=Path(os.environ['Q']);F=Q/'review'
lib=C.CDLL(str(O/'portrait.so'))
def ptr(x):
 assert x.flags.c_contiguous
 return C.c_void_p(x.ctypes.data)
def unit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)
def normal(v,f):
 a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
 return unit(np.stack([np.bincount(f.ravel(),np.repeat(t,3),minlength=len(v)) for t in a.T],1))
def surface(p,f,w,h,bary=False):
 p=np.ascontiguousarray(p,'f');f=np.ascontiguousarray(f,'i')
 z=np.empty((h,w),'f');idx=np.full((h,w),-1,'i')
 b=np.empty((h,w,3),'f') if bary else None
 lib.surface(ptr(p),len(p),ptr(f),len(f),w,h,ptr(z),ptr(idx),ptr(b) if bary else None)
 return z,idx,b
def cam(angle,elev=0):
 a,e=np.deg2rad([angle,elev]);s,c=np.sin(a),np.cos(a)
 return np.array([[-c,s,0],[np.sin(e)*s,np.sin(e)*c,-np.cos(e)],[s*np.cos(e),c*np.cos(e),np.sin(e)]])
def meshprep(v,f,uv,tex,col=None):
 v=np.ascontiguousarray(v,'f');f=np.ascontiguousarray(f,'i');uv=np.ascontiguousarray(uv,'f')
 c=np.zeros((len(f),3),'f') if col is None else np.ascontiguousarray(col,'f')
 n=np.ascontiguousarray(normal(v,f),'f')
 return v,n,f,uv,np.ascontiguousarray(tex,'uint8'),c
def draw(mesh,view,ppm,w,h,offset=None,style=0):
 v,n,f,uv,tex,c=mesh
 view=np.ascontiguousarray(np.vstack([view,offset if offset is not None else [w*.5,h*.5,0]]),'f')
 out=np.zeros((h,w,4),'uint8');dep=np.empty((h,w),'f')
 lib.portrait(ptr(v),ptr(n),len(v),ptr(f),len(f),ptr(uv),len(uv),ptr(c),ptr(tex),len(tex),ptr(view),C.c_float(ppm),w,h,ptr(out),ptr(dep),style)
 return out,dep
base=np.load(O/'base.npz')
xyz=base['v']*[-1,-1,1]
tri=np.array([0,1,2,0,2,3])
faces=base['f'][:,tri].reshape(-1,3).astype('i')
uv=base['uv'][:,tri].reshape(-1,3,2)
def board(tiles,cols,bg=(62,60,57)):
 a=tiles[0];w,h=a.size
 im=Image.new('RGB',(w*cols,h*((len(tiles)+cols-1)//cols)),bg)
 for j,t in enumerate(tiles):im.paste(t,(w*(j%cols),h*(j//cols)),t if t.mode=='RGBA' else None)
 return im
if __name__=='__main__':
 mesh=meshprep((xyz-[0,0,.2])*.15,faces,uv,Image.open(O/'texture_0.png').convert('RGBA'))
 images=[]
 for k in [0,90]:
  a,b=draw(mesh,cam(k),3333,680,800,style=2)
  t=Image.fromarray(a);d=ImageDraw.Draw(t)
  for i in range(-7,8):
   d.line([(0,400-i*50),(679,400-i*50)],(55,90,88,150))
   d.text((300,400-i*50),str(round(.2+i*.1,1)))
   d.line([(340-i*50,0),(340-i*50,799)],(55,90,88,100))
  images.append(t)
 board(images,2).save(O/'base.png')
