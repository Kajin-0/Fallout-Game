"""Retarget in meters, x to character right, y forward, z up."""
import os,json,numpy as np
from pathlib import Path
from scipy.spatial.transform import Rotation as Rot
from scipy.interpolate import PchipInterpolator
import hands
from math import sin,cos,radians
O=Path(os.environ['O']);R=Path(os.environ['R'])
marks=json.load(open(R/'profile_targets.json'))['tracks']
A=np.array
def unit(a):return a/max(np.linalg.norm(a),1e-9)
def rot(x=0,y=0,z=0):return Rot.from_euler('xyz',[x,y,z],degrees=True).as_matrix()
def align(a,b):
 a,b=unit(a),unit(b);s=np.cross(a,b);c=a@b
 if c<-.999999:return Rot.from_rotvec(unit(np.cross(a,[1,0,0]))*np.pi).as_matrix()
 return Rot.from_rotvec(unit(s)*np.arctan2(np.linalg.norm(s),c)).as_matrix()
def blend(a,b,u):return A(a)*(1-u)+A(b)*u
def keys(seq,n):return PchipInterpolator(np.linspace(0,n-1,len(seq)),A(seq))(np.arange(n))
def hmul(a,b):
 x=a[:,:3];y=b[:,:3]
 return np.c_[a[:,3:]*y+b[:,3:]*x+np.cross(x,y),a[:,3]*b[:,3]-(x*y).sum(1)]
angles=np.deg2rad([150,90,30,-30,-90,-150])
e=radians(22.5)
cams=A([[sin(u)*cos(e),cos(u)*cos(e),sin(e)] for u in angles],'f')
project=A([[[-cos(u),sin(u),0],[sin(e)*sin(u),sin(e)*cos(u),-cos(e)]] for u in angles])
# Axial follow-through at the fastest keys. Degrees about the upper arm,
# forearm, opposite upper arm and forearm. Fitted against relative rotation
# at both neighbours without moving elbow, wrist or any contact.
follow=[{'Throw2': [4, 12, 0, 0], 'Throw3': [18, -28, 0, 0], 'Throw4': [-10, 20, 0, 0], 'Throw5': [-5, 10, 0, 0], 'Throw6': [-7, 8, 0, 0], 'Forward1': [0, -6, 9, -21], 'Forward2': [0, -1, -7, -17], 'Forward3': [0, 0, -1, 31], 'Forward4': [0, 0, 0, 7], 'Chest7': [0, 0, -1, 4], 'Chest8': [0, 0, -3, 20], 'Chest9': [-2, 0, 3, -20], 'Chest10': [2, 0, 1, -4]},
{'Throw4': [-10, 1, 0, 0], 'Throw5': [10, -1, 0, 0], 'Throw6': [2, 0, 0, 0], 'Forward1': [-1, -14, -7, -19], 'Forward2': [0, -3, -37, 18], 'Forward3': [0, 0, 37, 0], 'Forward4': [0, 0, 8, 0], 'Chest7': [-1, 0, 6, -2], 'Chest8': [-3, -1, 28, -9], 'Chest9': [-15, -4, -28, 8], 'Chest10': [15, 4, -5, 2], 'Chest11': [3, 1, -1, 0]}]
rollfile=Path(__file__).with_name('axial.json')
axial=json.loads(rollfile.read_text()) if rollfile.exists() else {}
class Rig:
 def __init__(self,name):
  self.tag='';self.name=name;self.power=name=='T51b'
  self.scale=1.09 if self.power else 1
  self.ppm=164 if self.power else 170
  s=np.load(O/(name+'.npz'))
  self.zero=s['zero'];self.home=self.zero[:,:3,3]
  self.walk=s['walk'];self.bind=np.linalg.inv(s['bind'])
  self.v=s['v'].astype('f');self.w=s['weights'];self.faces=s['faces'];self.uv=s['uv']
  self.L=[np.linalg.norm(self.home[j+1]-self.home[j]) for j in range(19)]
  self.dq=name not in ('Vault','T51b')
  # The Vault auto-weights connected the nearby hanging hands to the outer thighs.
  # Mask in bind space only. Keep every face and all genuine wrist influences.
  if name=='Vault':
   leg=(np.abs(self.v[:,0])<.27)&(self.v[:,2]<1.01)
   self.w[leg,4:12]=0
   self.w/=self.w.sum(1,keepdims=True)
  self.v,self.w,self.faces,self.uv=hands.prepare(name,self.v,self.w,self.faces,self.uv,s['bind'],self.zero)
  if name=="Vault":
   from sculpt8 import shape
   from wipe9 import weights
   self.w=weights(self.v,self.w,self.faces)
   from r14.lower import fit
   self.basis=self.v;self.r9=shape(self.v,self.faces,s["bind"].copy())
   self.r9_weights=self.w
   self.r14,self.w14=fit(self.r9,self.w,self.faces)
   from r15.form import refine
   self.r15,self.w15=refine(self.r14,self.w14,self.faces)
   from r16.saddle import fit as saddle
   self.v,self.w=saddle(self.r15,self.w15,self.faces)
  if self.dq:self.shared=np.triu(self.w.T@self.w>0,1)
  self.rest()
  self.palm={j:A([0.,0.,-.078])*hands.size(name) for j in [5,9]}
 def rest(self):
  self.p=self.home.copy();self.d=np.tile(np.eye(3),(20,1,1));self.notes={};self.sockets={}
  self.take='';self.frames={};self.shapes={5:'rest',9:'rest'};self.done=False
  self.prop=None;self.blood=None;self.climbing=False
 def matrices(self):
  m=self.zero.copy();m[:,:3,3]=self.p;m[:,:3,:3]=self.d@self.zero[:,:3,:3]
  return m
 def deform(self):return self.skin()
 def mount(self,j,frame,kind):
  self.frames[j]=frame;self.shapes[j]=kind
  # Map the registered hanging hand basis to the actual anatomical frame.
  # Roll is defined by the thumb side, not by an Euler pitch in screen space.
  a=hands.spec(self.name,1 if j==5 else -1,kind)[2]
  self.d[j+2]=frame@rot(a*180/np.pi)@rot(90)
 def grasp(self,j,point,frame,kind,pole):
  side=1 if j==5 else -1
  off=frame@hands.spec(self.name,side,kind)[1]
  self.limb(j,A(point)-off,pole,np.eye(3))
  self.mount(j,frame,kind)
  self.sockets[j]=self.p[j+2]+off
  return self.sockets[j]
 def settle(self):
  if self.done:return
  self.done=True
  if self.name=='Vault' and self.prop and self.prop[0]=='pistol':
   self.shapes[5]=self.shapes[5].replace('trigger','sidearm')
  if self.name=='Vault' and self.prop and self.prop[0]=='huntingRifle':
   self.shapes[5]=self.shapes[5].replace('trigger','stock')
  # The anterior knee direction is the pole projected perpendicular to the
  # thigh. Use pelvic roll as the fallback near extension, avoiding pole flips.
  for j,side in [(12,1),(16,-1)]:
   a,b,c=self.p[j:j+3]
   u=unit(b-a);v=unit(c-b)
   lateral=align(-self.d[0][:,2],u)@self.d[0][:,0]
   normal=unit(np.cross(v,u))
   if normal@lateral<0:normal=-normal
   lateral=unit(lateral+.46*(normal@lateral)*normal)
   original=hands.frame(self.home[j+1]-self.home[j],[1,0,0])
   self.d[j]=hands.frame(u,lateral)@original.T
   ref=hands.frame(self.home[j+2]-self.home[j+1],[1,0,0])
   boot=self.d[j+2][:,0]
   self.d[j+1]=hands.frame(v,lateral+.6*boot)@ref.T
   # Control foot roll around the shank, especially at the two ground poses.
   tilt=align(self.home[j+2]-self.home[j+1],v)
   rel=Rot.from_matrix(self.d[j+2]@tilt.T).as_rotvec()
   if np.linalg.norm(rel)>1.185:
    self.d[j+2]=self.d[j+3]=Rot.from_rotvec(1.185*unit(rel)).as_matrix()@tilt
    self.chain(j+2,j+3)
  for j,side in [(5,1),(9,-1)]:
   a,b,c=self.p[j:j+3];fore=unit(c-b)
   upper=unit(b-a)
   neutral=align(unit(A([side*.47,.14,-1.])),fore)@unit(A([1.,0,side*.47]))
   if j not in self.frames:
    # Free hands continue the forearm. The old world-space pose is used
    # only as a mild gesture hint, never as an unconstrained wrist rotation.
    hint=self.d[j+2]@A([0.,0.,-1])
    palm=hands.frame(fore+.17*hint,neutral+.18*self.d[1][:,0])
    self.mount(j,palm,self.shapes[j])
   f=self.frames[j]
   # Transport bind roll, then share pronation between forearm and wrist.
   ref=hands.frame(self.home[j+2]-self.home[j+1],[1,0,0])
   radial=align(-self.d[j+2][:,2],fore)@f[:,0]
   angle=np.arctan2(fore@np.cross(neutral,radial),neutral@radial)
   roll=hands.roll(neutral,fore,angle*.78)
   self.d[j+1]=hands.frame(fore,roll)@ref.T
   ref=hands.frame(self.home[j+1]-self.home[j],[1,0,0])
   transport=align(unit(A([side*.51,0.,-1.])),upper)@unit(A([1.,0.,side*.51]))
   self.d[j]=hands.frame(upper,transport+.36*roll+.27*self.d[1][:,0])@ref.T
   self.notes['palm'+str(j)]=c-side*f[:,0]*.046
   self.notes['thumb'+str(j)]=c+f[:,2]*.055
   self.notes['elbow'+str(j)]=b
  if self.take in follow[self.power]:
   for j,twist in zip((5,6,9,10),follow[self.power][self.take]):
    turn=Rot.from_rotvec(unit(self.p[j+1]-self.p[j])*radians(twist))
    self.d[j]=turn.as_matrix()@self.d[j]
  for j,twist in zip((5,6,9,10),axial.get('T51b' if self.power else 'Leather' if self.name in ('Combat','Leather') else 'Vault',{}).get(self.tag,[])):
   if twist:self.d[j]=Rot.from_rotvec(unit(self.p[j+1]-self.p[j])*radians(twist)).as_matrix()@self.d[j]
  if self.name=='Vault' and self.tag.startswith('pistol/Idle') and self.tag[11:] not in ('0','10'):
   from wipe9 import roll_arm
   roll_arm(self,int(self.tag[11:]))
 def skin(self):
  t=self.matrices()@self.bind
  if not self.dq:
   X=(self.w@t[:,:3].reshape(20,-1).astype('f')).reshape(-1,3,4)
   pos=np.einsum('ijk,ik->ij',X[:,:,:3],self.v)+X[:,:,3]
   if self.name=='Vault' and self.tag.startswith('pistol/Idle') and self.tag[11:] not in ('0','10'):
    from wipe9 import deform
    return deform(self,pos,t)
   return pos
  q=Rot.from_matrix(t[:,:3,:3]).as_quat()
  # keep adjacent quaternion signs coherent for twists exceeding 180 degrees
  for j,par in enumerate([0,0,1,2,1,4,5,6,1,8,9,10,0,12,13,14,0,16,17,18]):
   if q[j]@q[par]<0:q[j]*=-1
  dual=np.c_[q,.5*hmul(np.c_[t[:,:3,3],np.zeros(20)],q)].astype('f')
  z=self.w@dual
  # For a few shoulder vertices a non-adjacent pair can span opposite
  # hemispheres. Blender picks the sign against the running local blend
  # in vertex group order. A parent-only pass can fold the sleeve here.
  conflicts=np.argwhere(self.shared & (q@q.T<0))
  if len(conflicts):
   active=np.logical_or.reduce([(self.w[:,a]>0)&(self.w[:,b]>0) for a,b in conflicts])
   weights=self.w[active]
   local=np.zeros((len(weights),8),'f')
   for j in np.flatnonzero(weights.any(0)):
    sign=np.where(local[:,:4]@dual[j,:4]<0,-1.,1.)
    local+=(weights[:,j]*sign)[:,None]*dual[j]
   z[active]=local
  z/=np.maximum(np.linalg.norm(z[:,:4],axis=1)[:,None],.0001)
  r=z[:,:3];s=z[:,3:4];u=z[:,4:7];v=z[:,7:]
  return self.v+2*(np.cross(r,np.cross(r,self.v)+s*self.v+u)+u*s-r*v)
 def chain(self,idx,child):
  self.p[child]=self.p[idx]+self.d[idx]@(self.home[child]-self.home[idx])
 def pivot(self,idx,Q,group):
  c=self.p[idx];self.p[group]=(self.p[group]-c)@Q.T+c;self.d[group]=Q@self.d[group]
 def limb(self,j,end,pole,turn):
  start=self.p[j];u=unit(end-start);a,b=self.L[j:j+2]
  bend=2.54 if j<12 else 2.53
  dist=np.clip(np.linalg.norm(end-start),np.sqrt(a*a+b*b+2*a*b*cos(bend)),np.sqrt(a*a+b*b+2*a*b*cos(.073)))
  along=(a*a-b*b+dist*dist)/(2*dist)
  side=hands.plane(pole-start,u)
  joint=start+along*u+np.sqrt(max(0,a*a-along*along))*side
  self.p[j+1]=joint;self.p[j+2]=start+u*dist
  for i in (j,j+1):
   self.d[i]=align(self.home[i+1]-self.home[i],self.p[i+1]-self.p[i])
  self.d[j+2]=turn
  if j>=12:
   self.d[j+3]=turn;self.chain(j+2,j+3)
 def body(self,x=0,y=0,drop=0,lean=0,yaw=0,roll=0,look=0,pelvis=0):
  self.p[0]+=A([x,y,-drop])*self.scale
  self.d[0]=rot(z=pelvis)
  self.d[1]=rot(-lean,roll,yaw)
  self.d[2]=rot(-lean*.55,roll*.6,yaw*.45)
  self.d[3]=rot(look-lean*.28,roll*.4,yaw*.17)
  for i in [4,8]:self.d[i]=self.d[1]
  for j,k in [(0,1),(1,2),(2,3),(1,4),(4,5),(1,8),(8,9),(0,12),(0,16)]:self.chain(j,k)
 def foot(self,j,x,y,lift=0,angle=0,yaw=0,out=.22):
  sign=1 if j==12 else -1
  turn=rot(angle,0,yaw)
  goal=A([x*self.scale,y*self.scale,lift*self.scale+self.home[j+2,2]])
  self.limb(j,goal,self.p[j]+A([sign*out,.9,.04]),turn)
 def hand(self,j,target,pitch=5,flare=0,twist=0,pole=None):
  sign=1 if j==5 else -1
  # joint offset rotates with the hand. The stock, grip and barrel remain rigid.
  turn=rot(pitch,flare,twist)
  off=turn@self.palm[j]
  if pole is None:pole=self.p[j]+A([sign*.36,-.62,-.7])
  self.frames.pop(j,None)
  self.limb(j,A(target)-off,pole,turn)
  self.sockets[j]=self.p[j+2]+off
  return self.sockets[j]
 def gait(self,i):
  take=self.walk[i%8]
  self.p=take[:,:3,3].copy();self.d=take[:,:3,:3]@self.zero[:,:3,:3].transpose(0,2,1)
  # Correct support travel for the game’s 84x40 hex projection. Only adjust
  # loaded ankles, retaining the registered swing, boot pitch and knee poles.
  # Weight shift into the stance. The free ankle passes below the shin.
  swing=12 if i<4 else 16
  if i%4==0:
   self.limb(swing,self.p[swing+2]+[0,.035,-.038],self.p[swing+1],self.d[swing+2].copy())
  for j,phase in [(12,(i-4)%8),(16,i%8)]:
   if phase not in [1,7]:continue
   mid=self.walk[4 if j==12 else 0,j+2,:3,3]
   stride=22.16*310/(self.ppm*214*(1 if self.power else .94))
   dest=self.p[j+2].copy();dest[1]=mid[1]+(stride if phase==7 else -stride)
   saved=self.d[j:j+2].copy();original=self.p[j:j+3].copy()
   self.limb(j,dest,original[1],self.d[j+2].copy())
   for k in [0,1]:
    self.d[j+k]=align(original[k+1]-original[k],self.p[j+k+1]-self.p[j+k])@saved[k]
 def hanging(self,j):
  for n in range(j,j+3):self.d[n]=np.eye(3);self.chain(n-1,n)
 def landmarks(self):
  d={k:self.p[j].copy() for j,k in [(0,'belt'),(7,'handA'),(11,'handB'),(13,'kneeA'),(17,'kneeB'),(14,'bootA'),(18,'bootB')]}
  d['head']=self.p[3]+self.d[3]@A([0,.03,.112])
  d.update(self.notes);return d
