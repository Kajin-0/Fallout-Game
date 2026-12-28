"""Bake rigid mounts and fitted clothing through the standard hand/prop baker."""
from cloth import *
from forge import Pattern
from masks import encode, surface, pivot, maximum_filter, minimum_filter
def classify(v,w,f,name):
 x,y,z=v[f].mean(1).T
 j=w[f].mean(1).argmax(1)
 face=(abs(x)<.12)&(z>1.575)
 jaw=(abs(x)<.104)&(z>1.551)&(y>.07)
 neck=(abs(x)<.108)&(z>1.504)
 bare=expose(x,y,z,name)
 return np.select([face,jaw,neck,bare,(j==0)|(j>=12)],[1,7,2,3,8],default=0)
class Dressed(Baker):
 def __init__(self,q,name):
  self.r=q;self.name=name
  tailor(q,name)
  self.pattern=Pattern(q,name)
  self.calf={j:np.flatnonzero((q.w[:,j]>.28)&(q.v[:,2]>.101)&(q.v[:,2]<.47)) for j in (13,17)}
  self.axis={j:align([0,0,1],self.pattern.bind[j]-self.pattern.bind[j+1]) for j in self.calf}
  self.restGear=np.ascontiguousarray(self.pattern.v,"f")
  self.space=np.empty((6,1250,1250,4),'uint8')
  self.tex=np.load(O/(name+'-tex.npy'),mmap_mode='r')
  self.ppm=127.5
  self.variants={};self.parts={len(q.faces):classify(q.v,q.w,q.faces,name)}
 def render(self,layer=None):
  q=self.r
  # Lift the fore-end around the plate. Both wrists and the firearm
  # translate together. No independent grip or camera-space correction.
  if self.name=='Combat' and q.tag in ('huntingRifle/FireHigh0','huntingRifle/FireHigh2','huntingRifle/FireHigh4'):
   q.limb(5,q.p[7],q.p[6]+q.prop[2][:,0]*.34,q.d[7])
  if q.tag.startswith('huntingRifle/Stop'):
   i=int(q.tag[-1])
   delta=q.d[1]@A([[-.005,.027,.026],[-.027,.047,.031],[-.017,.033,.028],[-.009,.015,.016]][i])
   # The widest transverse transfers need earlier yaw around the
   # centre of the two hands to clear the outside of the right breastplate.
   if i<=2:
    w,p,T=q.prop
    local=q.d[1].T@(p-q.p[1])
    yaw=float(np.clip((.25-local[1])*100,0,14))*[.27,1,.33][i]
    R=q.d[1]@rot(z=yaw)@q.d[1].T
    pivot=q.p[11]*.53+q.p[7]*.47
    swivel=lambda x:pivot+R@(x-pivot)
    q.prop=(w,swivel(p),R@T)
    for j in (5,9):
     if i==0 and j==9:continue
     q.p[j+2]=swivel(q.p[j+2])
     q.mount(j,R@q.frames[j],q.shapes[j])
     q.sockets[j]=swivel(q.sockets[j])
    for h in ('grip','butt','muzzle','mount','support'):
     if h in q.notes:q.notes[h]=swivel(q.notes[h])
   positions=q.p.copy()
   for _ in range(5):
    for j in (5,9):
     if i==0 and j==9:continue
     u=positions[j+2]+delta-q.p[j]
     delta-=unit(u)*max(0,np.linalg.norm(u)-sum(q.L[j:j+2])+.006)
   for j in (5,9):
    if i==0 and j==9:
     q.limb(9,positions[11]+[.004,-.006,.025],positions[10]+[-.052,.011,.018],q.d[11]);q.sockets.pop(9,None);continue
    pole=positions[j+1]+q.d[1]@(A([-.19,.16,.03]) if j==9 else A([.046,0,0]))
    q.limb(j,positions[j+2]+delta,pole,q.d[j+2])
    q.sockets[j]=q.sockets[j]+delta
    assert np.linalg.norm(q.p[j+2]-positions[j+2]-delta)<1e-5
   w,p,T=q.prop;q.prop=(w,p+delta,T)
   for h in ('grip','butt','muzzle','mount','support'):
    if h in q.notes:q.notes[h]=q.notes[h]+delta
  return super().render(layer)
 def garment(self,v,f,c,hand,count):
  q=self.r
  if count not in self.parts:
   alt=next(x for x in self.variants.values() if len(x['uv'])==count)
   self.parts[count]=classify(alt['v'],alt['w'],alt['f'][:count],self.name)
  g,t,col,low=self.pattern.pose(q)
  # Tuck the boot upper under each overlapping greave. Keep the toe
  # and the registered sole completely outside the adjustment.
  if not q.blood:
   for j in (13,17):
    idx=self.calf[j];T=(q.matrices()@q.bind)[j,:3,:3]@self.axis[j]
    p=(v[idx]-q.p[j+1])@T
    h=p[:,2];offset=.006-.22*h
    u=p[:,0];y=p[:,1]-offset
    r=np.interp(h,[.018,.105,.302],[.063,.061,.08])
    weight=np.clip(np.minimum((h-.014)/.04,(.341-h)/.027),0,1)
    k=weight*np.maximum(0,1-1/np.maximum(1,np.hypot(u/r,y/(r+.009))))
    p[:,0]-=u*k;p[:,1]-=y*k
    v[idx]=p@T.T+q.p[j+1]
  wear=self.name!='Metal'
  if wear:
   c=c.copy()
   if self.name=='Jacket':
    centres=v[f[-len(hand):]].mean(1)
    close=np.minimum.reduce([np.linalg.norm(centres-q.p[i],axis=1) for i in [7,11]])<.086
   else:close=np.ones(len(hand),bool)
   glove=c[-len(hand):]
   glove[close,:3]=glove[close,:1]*np.array([.196,.181,.172])
   glove[close,3]=203
  else:close=np.zeros(len(hand),bool)
  self.groups=np.r_[self.parts[count],np.zeros(len(f)-count-len(hand),'i'),np.where(close,6,5),np.where(low,8,6)]
  self.gear=g;self.human=v
  return np.vstack([v,g]),np.vstack([f,t+len(v)]),np.vstack([c,col])
 def spans(self,d,im,ox,oy):
  q=self.r;v,f,first,cams,shift=self.geometry
  mat=q.matrices()[3]@q.bind[3];origin=mat[:3,:3]@pivot+mat[:3,3]+shift
  P=np.vstack([basis(elevation(q))[1][d],cams[d]])
  center=P@origin;center[:2]=center[:2]*self.ppm+[ox,oy]
  parts=np.r_[self.groups,np.full(len(f)-first,6),-1]
  p=v@P.T;p[:,:2]=p[:,:2]*self.ppm+[ox-.5,oy-.5]
  z,idx,_=surface(p,f,*im.size)
  part=parts[idx];red,green,blue,alpha=np.asarray(im).astype('i').transpose(2,0,1)
  jaw=part==7
  if jaw.any():
   free=minimum_filter(alpha,size=2*max(2,round(self.ppm*.022))+1)<92
   part[jaw&free]=1;part[jaw&~free]=2
  old=part==1;other=(part>=0)&~old
  front=(other&(z>center[2]-.012)&(part!=2))|(part==8)
  remove=(maximum_filter(old,size=3)&~other)|(old&~front)
  if self.name=='Combat':remove[:]=False;front[:]=False
  skin=((part==2)|(part==3)|(part==5)|(old&(self.name=='Combat')))&(red>green+8)&(green>=blue+1)&(red>blue*1.15)&(red>36)&(alpha>25)&~remove
  self.lower=(part==8)&(alpha>=100)
  return encode((remove,front,skin),center,self.ppm)
