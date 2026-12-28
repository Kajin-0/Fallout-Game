from camera5 import basis,elevation,flight
from rig import *
import damage
from PIL import Image
import ctypes as C,sys,time
lib=C.CDLL(str(O/'plates.so'))
def ptr(x):
 assert x.flags.c_contiguous
 return C.c_void_p(x.ctypes.data)
class Baker:
 def __init__(self,rig):
  self.r=rig
  if rig.name!='Vault':
   im=Image.open(O/(rig.name+'.image')).convert('RGBA');im.thumbnail((1280,1280),Image.Resampling.LANCZOS);self.tex=np.array(im)
  self.space=np.empty((6,1250,1250,4),'uint8')
  self.ppm=rig.ppm*.75
  if rig.name=='Vault':
   folder=R/'surfaces'
   pigment=np.array(Image.open(folder/'albedo.png').convert('RGBA'))
   pigment[:,:,3]=np.asarray(Image.open(folder/'material.png'))
   relief=np.array(Image.open(folder/'relief.png'),'f')
   gradient=np.zeros_like(pigment)
   for i in range(2):
    gradient[:,:,i]=(128+(np.roll(relief,-1,1-i)-np.roll(relief,1,1-i))*.66).clip(0,255)
   self.tex=np.concatenate([pigment,gradient])
   self.ppm=191.25
  self.variants={}

 def render(self,layer=None):
  q=self.r;q.settle()
  fs,uv=q.faces,q.uv
  if q.blood:
   kind,t=q.blood
   mode='Entry' if kind=='Chest' and t<4 else kind
   if mode not in self.variants:self.variants[mode]=damage.make(q,mode)
   piece=self.variants[mode];v=damage.apply(q,piece)
   fs,uv=piece['f'],piece['uv']
  else:v=q.deform()
  skin_faces=len(uv)
  # Fixed world registration: move only to establish the sole / ground constraint.
  hand,ht,hc=hands.combine(q)
  floor=0 if q.climbing else float(min(v[:,2].min(),hand[:,2].min()))
  floor-=flight(q)
  fs=np.vstack([fs,ht+len(v)]);v=np.vstack([v,hand])
  shift=A([0,0,-floor])
  marks=q.landmarks()
  colors=np.vstack([piece["c"],hc]) if q.blood else hc
  if hasattr(self,'garment'):
   v,fs,colors=self.garment(v,fs,colors,ht,skin_faces)
   if q.tag.startswith('body/') or q.tag=='classic/340':
    floor=min(floor,float(self.gear[:,2].min())-flight(q))
    shift[2]=-floor
  propStart=len(fs)
  if q.prop is not None or q.blood:
   from props import equipment
   m,t,c=equipment(q);colors=np.vstack([colors,c])
   if len(t):fs=np.vstack([fs,t+len(v)]);v=np.vstack([v,m])
  v=np.ascontiguousarray(v+shift,'f')
  cams,project=basis(elevation(q))
  if hasattr(self,'garment'):self.geometry=(v,fs,propStart,cams,shift)
  if layer:return layer(q,v,fs,propStart,cams,shift)
  dim=np.zeros((6,4),'i')
  tex=self.tex
  lib.render(ptr(v),len(v),ptr(fs),len(fs),ptr(uv),skin_faces,ptr(colors),ptr(tex),tex.shape[1],tex.shape[1] if q.name=="Vault" else tex.shape[0],ptr(cams),C.c_float(self.ppm*2),1250,0,ptr(dim),ptr(self.space),8 if q.name=='Vault' else int(q.name in ('T51b','Metal')),C.c_float(.801 if q.power else 1.),ptr(self.restGear) if hasattr(self,"garment") else None,len(self.human) if hasattr(self,"garment") else 0)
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
