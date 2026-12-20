"""One periodic run. Coordinates in metres, pitch from downward vertical."""
from arms import *
from scipy.interpolate import CubicSpline
skins=['Vault','Leather','Jacket','Metal','Combat','Peasant','T51b']
carries=['free',*weapons]
names=['NE','E','SE','SW','W','NW']
# Right support is 9, 0 and 1, with toe-off at 2. Opposite leg lands at 4.
def spline(values):
 return CubicSpline(np.arange(11),np.r_[values,values[:1]],bc_type='periodic')
def channel(*values):return spline(A(values,float))
thigh=channel(30,6,-20,-34,0,37,63,78,58,36)
shank=channel(-25,-28,-36,-66,-95,-119,-110,-32,40,-11)
pitch=channel(0,-7,-47,-104,-124,-117,-88,-24,24,1)
knee=channel(.117,.135,.129,.125,.108,.104,.102,.096,.112,.122)
ankle=channel(.084,.084,.084,.093,.110,.111,.107,.1,.101,.084)
tilt=channel(16,14,11,15,22,17,14,11,14,19)
chest=channel(-2,15,26,21,13,0,-16,-26,-24,-12)
hips=channel(4,-7,-12,-14,-8,-2,8,12,15,9)
lean=channel(-1,1,4,4,2,0,-2,-3,-4,-2)
upper=channel(-32,-15,-5,-13,-28,-36,-50,-57,-53,-48)
fore=channel(23,79,111,66,30,-1,-4,4,8,12)
flare=channel(.307,.299,.323,.33,.302,.312,.335,.344,.322,.308)
curl=channel(.313,.243,.134,.213,.252,.295,.337,.338,.293,.301)
roll=channel(-14,-5,13,4,1,-8,-22,-34,-29,-23)
def vector(v,x,p):
 a=np.deg2rad(p)
 return A([x,np.sin(a)*np.sqrt(v*v-x*x),-np.cos(a)*np.sqrt(v*v-x*x)])
def base(t):
 out=[tilt(t),chest(t),lean(t),hips(t)]
 for u in [t,(t+5)%10]:
  out.extend([thigh(u),shank(u),pitch(u),knee(u),ankle(u),upper(u),fore(u),flare(u),curl(u)])
 return A(out)
curve=Path(__file__).with_name('run-fit.json')
def periodic(tracks):return CubicSpline(np.arange(11),np.vstack([tracks,tracks[:1]]),bc_type="periodic")
values=periodic(A(json.loads(curve.read_text())) if curve.exists() else A([base(t) for t in range(10)]))
def free_arm(q,t,j,side,params):
 upperPitch,lowerPitch,out,inside=params
 phase=(t+(5 if j==9 else 0))%10
 s=q.scale;u=phase
 heavy=q.power
 extra=.086 if heavy else .021 if q.name in ('Combat','Metal','Leather','Jacket') else 0
 x=side*(out+extra)
 end=side*(inside+extra+(.09 if heavy else 0))
 a=q.L[j];b=q.L[j+1]
 q.p[j+1]=q.p[j]+vector(a,np.clip(x-q.p[j,0],-a*.75,a*.75),upperPitch)
 q.p[j+2]=q.p[j+1]+vector(b,np.clip(end-x,-b*.85,b*.85),lowerPitch)
 axis=unit(q.p[j+2]-q.p[j+1])
 radial=hands.roll(hands.plane(A([1.,0.,0.]),axis),axis,np.deg2rad(side*roll(u)))
 q.mount(j,hands.frame(axis,radial),'loose' if q.name=='Vault' else 'rest')
def joint_pose(q,t,w,params):
 q.rest();t=t%10
 q.tag=w+'/Run'+str(t);q.stock=None;q.shaft='wrap';q.choke=0;q.toss=0
 q.climbing=True
 q.body(lean=params[0],yaw=params[1],roll=params[2],pelvis=params[3],look=-2)
 q.d[3]=rot(-6-params[0]*.24,params[2]*.3,params[1]*.11)
 q.p-=q.p[0].copy()
 for j,side in [(12,1),(16,-1)]:
  u=(t+(5 if j==16 else 0))%10
  a,b,c,k,l=params[4:9] if side==1 else params[13:18]
  # Ease the heel before the thigh and calf touch, including interpolated samples.
  b=max(b,a-(132 if q.power else 146))
  x=side*(k+(.043 if q.power else 0))
  end=side*(l+(.061 if q.power else 0))
  q.p[j+1]=q.p[j]+vector(q.L[j],x-q.p[j,0],a)
  q.p[j+2]=q.p[j+1]+vector(q.L[j+1],end-x,b)
  q.d[j+2]=q.d[j+3]=rot(z=side*6)@rot(c)
  q.chain(j+2,j+3)
 for j,side in [(5,1),(9,-1)]:free_arm(q,t,j,side,params[9:13] if side==1 else params[18:22])
 if w!='free':carry(q,t,w)
 q.settle()
# Fixed push-off patch measured relative to ankle on the registered sole.
pads=dict(Vault=.189,Jacket=.155,Leather=.179,Combat=.150,Metal=.198,Peasant=.186,T51b=.238)
def pivot(q,side):
 return A([side*.010,pads[q.name],-.161 if q.power else -.084])
def pad(q,side):
 j=14 if side==1 else 18
 return q.p[j]+q.d[j]@pivot(q,side)
def travel(q):return .255*(1.095 if q.power else 1.)
def contact(q,side,u):
 # 9 through 2. Roll the sole over the metatarsal patch.
 return pads[q.name] + (.014 if not q.power else .023) - u*travel(q)
def pose_track(q):
 if hasattr(q,'stride'):return q.stride
 data=values(np.arange(10))
 for i,row in enumerate(data):
  for j,side,t in [(4,1,i),(13,-1,(i+5)%10)]:
   a,b,c,k,l=row[j:j+5]
   if t in (0,1,2,9):
    # Rigid rotation of both segments leaves knee flexion intact.
    ankleY=contact(q,side,t if t!=9 else -1)-(rot(z=side*6)@rot(c)@pivot(q,side))[1]
    row[j+4]=.086
    if t==2:
     row[j+2]=-43
     row[j+1]-=4
     c=-43
    for count in range(2):
     joint_pose(q,i,'free',row)
     m=14 if side==1 else 18
     length=q.p[m-2,2]-q.p[m,2]
     row[j:j+2]+=np.rad2deg((ankleY-q.p[m,1])/length)
   elif t==3:
    row[j+2]=-116
   elif t in (5,6):
    row[j+1]+=max(0,a-b-145)
   elif t==8:
    row[j+2]=29
   if t==2:
    row[j+8]=.138
    row[j+5]=10
    row[j+6]=110
   if t in (3,8):row[j+7]=max(.288,row[j+7])
   row[j+3]=max(row[j+3],.097)
   row[j+4]=max(row[j+4],.080)
   # Separate the returning wrist from the ribs.
   row[j+7]=max(row[j+7],.292)
   if t in (4,5,6,7,8,9):row[j+8]=max(.283,row[j+8])
 q.stride=periodic(data)
 q.ends={}
 for t in [2,4,7,9]:
  joint_pose(q,t,'free',data[t])
  q.ends[t]=-float(q.skin()[:,2].min())
 return q.stride
def run(q,t,w='free'):
 t=t%10
 row=pose_track(q)(t)
 # Anchor the pad during loading and roll-off, including half keys.
 for j,side,u in [(4,1,(t+1)%10-1),(13,-1,(t-4)%10-1)]:
  if not -1<=u<=2:continue
  offset=rot(z=side*6)@rot(row[j+2])@pivot(q,side)
  row[j+4]=.078-side*offset[0]
  joint_pose(q,t,'free',row)
  m=14 if side==1 else 18
  y,z=q.p[m-2,1:]-q.p[m,1:]
  Y=contact(q,side,u)-offset[1]-q.p[m-2,1]
  row[j:j+2]+=np.rad2deg(np.arcsin(np.clip(Y/np.hypot(y,z),-.999,.999))+np.arctan2(y,z))
 joint_pose(q,t,w,row)
 # Exact contact with the rigged sole. The flight arc is above the plane.
 phase=t%5
 height=-float(q.skin()[:,2].min())
 if 2<phase<4:
  key=2 if t<5 else 7
  u=(phase-2)*.5
  height=max(height,(1-u)*q.ends[key]+u*q.ends[key+2]+.143*u*(1-u))
 q.p[:,2]+=height
 for key in ['palm5','palm9','grip','muzzle','butt','tip']:
  if key in q.notes:q.notes[key]=q.notes[key]+[0,0,q.p[0,2]]
 for j in q.sockets:q.sockets[j]=q.sockets[j]+[0,0,height]
 if q.prop:
  item,pos,rotor=q.prop
  q.prop=item,pos+[0,0,q.p[0,2]],rotor
 return q


def carry(q,t,w):
 # The existing walking grip is in the right hand. Holstered items do not
 # reach this path. A rifle rides at its balance point and a spear stays level.
 s=q.scale
 u=np.cos((t-2.3)*2*np.pi/10)
 heavy=q.power
 x=.502 if heavy else (.395 if q.name in ('Metal','Combat','Leather','Jacket') else .364)
 side=q.p[5]+A([.31,-.55,-.71])
 rifle=w=='huntingRifle'
 spear=w=='spear'
 if rifle or spear:
  F=axis(-3+4*u if spear else -14+8*u)
  # Continuous pronation and one grasp throughout the loop.
  bank=(-38 if heavy else -16)+3*np.cos((t-1)*2*np.pi/10)
  grip=q.grasp(5,A([x,.108+.14*u,.012 if heavy else -.053+.041*u]),F@rot(-90)@rot(z=bank),'fore' if spear else 'over+',side)
  pos=grip if spear else grip-F@A([0,.13,bore[w]-.012])
  q.prop=(w,pos,F);q.notes.update(grip=grip,butt=pos-back[w]*F[:,1]+bore[w]*F[:,2])
  q.notes['tip' if spear else 'muzzle']=pos+length[w]*F[:,1]+bore[w]*F[:,2]
 else:
  g=A([x,.152+.178*u,(.037 if heavy else -.018)+.067*u])
  F=axis(-65+16*u if w!='smg10' else -54+17*u)
  bank=(-29 if heavy else -17)+4*np.cos((t-1)*2*np.pi/10)
  pos=q.grasp(5,g,F@rot(-17)@rot(z=bank),'trigger+',side)
  q.prop=w,pos,F
  q.notes.update(grip=pos,butt=pos-back[w]*F[:,1]+bore[w]*F[:,2],muzzle=pos+length[w]*F[:,1]+bore[w]*F[:,2])

def gather(q,side,k):
 # Swing leg recovers underneath the pelvis, then the stance widens.
 run(q,0 if side==1 else 5)
 p=q.p.copy();d=q.d.copy()
 q.rest();q.climbing=True;q.tag='free/Gather'
 u=[.36,.73][k]
 q.p[0]=blend(p[0],q.home[0],u)
 for j in [0,1,2,3,4,8]:q.d[j]=between(d[j],np.eye(3),u)
 for j,l in [(0,1),(1,2),(2,3),(1,4),(4,5),(1,8),(8,9),(0,12),(0,16)]:q.chain(j,l)
 for j,sg in [(12,1),(16,-1)]:
  loaded=sg==side
  goal=blend(p[j+2],q.home[j+2],([0,.52] if loaded else [.66,1])[k])
  angle=0
  goal[2]=q.home[j+2,2]
  if not loaded and k==0:goal[2]+=.109;angle=-27
  elif loaded and k==1:goal[2]+=.022
  q.limb(j,goal,q.p[j]+[sg*.25,.79,0],rot(angle))
 for j,sg in [(5,1),(9,-1)]:
  q.limb(j,blend(p[j+2],q.home[j+2],u),q.p[j]+[sg*.32,-.36,-.71],np.eye(3))
  if q.name=='Vault':q.shapes[j]='loose'
 q.settle()
 q.p[:,2]-=q.skin()[:,2].min()
 return q
