from rig import *
from PIL import Image
import ctypes as C,sys,time
lib=C.CDLL(str(O/'plates.so'))
def ptr(x):
 assert x.flags.c_contiguous
 return C.c_void_p(x.ctypes.data)
class Baker:
 def __init__(self,rig):
  self.r=rig
  im=Image.open(O/(rig.name+'.image')).convert('RGBA');im.thumbnail((1280,1280),Image.Resampling.LANCZOS);self.tex=np.array(im)
  self.space=np.empty((6,1250,1250,4),'uint8')
  self.ppm=rig.ppm*.75
  # Separate render-only damage mask. Never alter the original skin or apply
  # it to a survivable action. Keep UV triangles paired with their mesh faces.
  elbow=np.linalg.inv(rig.bind)[6,:3,3]
  arm=rig.w[:,5:8].sum(axis=1)>.57
  keep=~(arm & (rig.v[:,2]<elbow[2]+.042))
  self.trim=keep[rig.faces].all(1)
  self.sleeve=rig.faces[self.trim],rig.uv[self.trim]

 def render(self):
  q=self.r;q.settle();v=q.deform();fs=q.faces
  uv=q.uv
  if q.blood and q.blood[0]=='Chunk':
   fs,uv=self.sleeve
   hidden=np.ones(len(v),bool);hidden[fs.ravel()]=False
   v[hidden]=q.p[5]
  skin_faces=len(fs)
  # Fixed world registration: move only to establish the sole / ground constraint.
  hand,ht,hc=hands.combine(q)
  floor=0 if q.climbing else float(min(v[:,2].min(),hand[:,2].min()))
  fs=np.vstack([fs,ht+len(v)]);v=np.vstack([v,hand])
  shift=A([0,0,-floor])
  marks=q.landmarks()
  colors=hc
  if q.prop is not None or q.blood:
   from props import equipment
   m,t,c=equipment(q);colors=np.vstack([hc,c])
   fs=np.vstack([fs,t+len(v)]);v=np.vstack([v,m])
  v=np.ascontiguousarray(v+shift,'f')
  dim=np.zeros((6,4),'i')
  tex=self.tex
  lib.render(ptr(v),len(v),ptr(fs),len(fs),ptr(uv),skin_faces,ptr(colors),ptr(tex),tex.shape[1],tex.shape[0],ptr(cams),C.c_float(self.ppm*2),1250,0,ptr(dim),ptr(self.space),int(q.name in ('T51b','Metal')),C.c_float(.801 if q.power else 1.))
  views=[]
  for d,(w,h,x,y) in enumerate(dim.tolist()):
   assert 1<w<1250 and 1<h<1250,(q.name,w,h)
   im=Image.fromarray(self.space[d].reshape(-1,4)[:w*h].reshape(h,w,4)).resize((w//2,h//2),Image.Resampling.LANCZOS)
   px={k:np.round((project[d]@(a+shift))*self.ppm,2).tolist() for k,a in marks.items()}
   views.append((im,x//2,y//2,px))
  return views,marks,floor
if __name__=='__main__' and sys.argv[1]=='zero':
 for name in sys.argv[2:]:
  q=Rig(name);b=Baker(q);t=time.time()
  views,_,z=b.render()
  print(name,z,time.time()-t)
  canvas=Image.new('RGBA',(660,263),(94,82,68,255))
  for i,d in enumerate([0,1,2]):
   im,x,y,_=views[d];canvas.alpha_composite(im,(i*220+110-x,230-y))
  canvas.save(O/(name+'-zero.png'))
