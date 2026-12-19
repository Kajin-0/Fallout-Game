"""Local prop coordinates. Right hand at origin, muzzle along +Y."""
from rig import *
from arms import length,back,bore
from functools import lru_cache
dark=(32,34,35,42);iron=(72,76,77,60);steel=(124,129,132,73);oak=(132,66,36,16);bronze=(186,134,53,32);wrap=(172,145,105,12)
class Geometry:
 def __init__(self):self.v=[];self.t=[];self.c=[]
 def face(self,vs,col):
  a=len(self.v);self.v.extend(vs)
  for i in range(2,len(vs)):
   self.t.append([a,a+i-1,a+i]);self.c.append(col)
 def tube(self,pos,r,depth,col,n=10,r2=None,turn=None):
  ang=np.arange(n)*np.pi*2/n
  rings=[]
  for y,radius in [(-depth/2,r),(depth/2,r if r2 is None else r2)]:
   v=np.stack([radius*np.cos(ang),np.full(n,y),radius*np.sin(ang)],1)
   rings.append((v if turn is None else v@turn.T)+pos)
  a,b=rings
  for i in range(n):self.face([a[i-1],a[i],b[i],b[i-1]],col)
  self.face(a,col);self.face(b[::-1],col)
 def box(self,pos,dims,col,turn=None):
  x,y,z=A(dims)/2
  v=A([[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]])
  if turn is not None:v=v@turn.T
  for f in [[0,1,2,3],[4,5,6,7],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]:self.face(v[f]+pos,col)
 def mesh(self):return A(self.v,'f'),A(self.t,'i'),A(self.c,'uint8')
@lru_cache(None)
def model(w):
 g=Geometry();tube=g.tube;box=g.box;l=length[w];b=back[w];z=bore[w]
 def rod(a,end,d,c,d2=None):tube([0,(a+end)/2,z],d,end-a,c,r2=d2)
 if w=='spear':
  rod(-b,.76,.019,oak,.018)
  for j in range(18):rod(.334+j*.024,.354+j*.024,.023,wrap if j%3==0 else dark)
  for j in range(4):
   y=.72+.058*j
   for side in [1,-1]:
    a=[.018*side,y,0];d=[0,y-.056,.060*(1-j*.14)];t=[0,min(l,y+.18),0]
    g.face([a,t,d],steel);g.face([a,t,[0,y,-.034]],iron)
  rod(.69,l,.026,steel,.002);rod(-b,-b+.044,.025,iron)
  box([.012,.56,-.073],[.014,.041,.16],wrap,rot(28));box([-.017,.57,-.055],[.014,.026,.124],wrap,rot(-13))
 else:
  box([0,-.022,-.015],[.055,.062,.166],dark,rot(17))
  if w=='smg10':
   # Machined upper with recessed port, heat shield vents, shrouded barrel,
   # raised sights, tapered magazine and a steel folding stock.
   rod(-.094,.312,.053,iron,.047)
   box([0,.077,z-.033],[.072,.31,.064],dark)
   box([0,.064,z+.039],[.068,.258,.022],steel)
   for side in (-1,1):
    x=side*.051
    box([x,.096,z+.006],[.011,.115,.036],dark)
    box([x*1.1,.061,z+.009],[.01,.039,.023],steel)
    box([x,-.143,z-.01],[.013,.085,.016],iron,rot(11))
    for j in range(3):
     tube([x,.201+j*.041,z+.003],.013,.01,dark,turn=rot(z=90))
    for j in range(2):
     tube([side*.039,.008+j*.147,z-.041],.009,.009,steel,turn=rot(z=90))
   box([0,-.181,z-.037],[.109,.018,.086],dark)
   box([0,.161,z-.064],[.081,.106,.058],iron)
   box([0,.182,-.058],[.053,.063,.177],(55,58,56,30),rot(-12))
   for j in range(2):box([0,.169+j*.024,-.058],[.061,.009,.153],iron,rot(-12))
   box([0,.2,-.141],[.066,.078,.019],dark,rot(-12))
   box([0,.074,.002],[.015,.106,.015],iron)
   rod(.305,.327,.055,steel);rod(.327,l,.029,dark);rod(l-.021,l,.035,iron);rod(l-.004,l+.002,.019,dark)
   box([0,.291,z+.055],[.018,.021,.047],dark);box([0,-.056,z+.054],[.05,.037,.026],dark)
   tube([0,-.022,z+.075],.014,.059,iron,turn=rot(z=90))
  else:
   laser=w=='laserRifle';shot=w=='combatShotgun'
   box([0,-b+.119,z-.052],[.075,.273,.108],iron if laser else dark if shot else oak,rot(13))
   box([0,-b+.01,z-.075],[.09,.03,.157],dark)
   box([0,.079,z-.014],[.092,.327,.099],iron if laser else dark)
   rod(-.126,.25,.049,iron)
   for side in [-1,1]:
    box([side*.046,.052,z+.005],[.012,.116,.037],steel)
    box([side*.054,.068,z+.005],[.007,.067,.022],dark)
    for j in [0,1]:tube([side*.05,.017+j*.102,z-.035],.01,.013,bronze,turn=rot(z=90))
   box([0,.062,z-.081],[.03,.094,.014],iron)
   if laser:
    box([0,.162,z],[.135,.25,.169],bronze)
    for j in range(3):box([0,.085+j*.08,z],[.144,.016,.176],dark)
    box([0,.006,z+.122],[.099,.17,.091],iron)
    rod(.185,l,.059,(142,145,112,58))
    for j in range(6):
     tube([0,.41+j*.082,z],.032,.115,dark,turn=rot(z=90))
    rod(l-.056,l,.069,iron);rod(l-.02,l,.048,(255,76,37,11))
    for x in [-.065,.065]:
     for j in range(10):
      a=j*np.pi*.18
      tube([x,-.02+.126*cos(a),z-.036+.127*sin(a)],.013,.093,dark,turn=rot(np.rad2deg(a)+90))
   elif shot:
    rod(.186,l,.037,steel)
    rod(.19,.617,.063,iron)
    for j in range(6):tube([0,.263+.057*j,z+.02],.019,.126,dark,turn=rot(z=90))
    box([0,.067,z-.102],[.081,.117,.135],dark)
    box([0,.391,z-.057],[.091,.238,.078],dark)
    tube([0,.46,z-.068],.032,.33,iron)
   else:
    rod(.13,l,.021,iron)
    tube([.071,-.023,z+.025],.016,.082,steel,turn=rot(z=90))
    box([0,.101,z-.069],[.067,.075,.067],iron)
    box([0,l-.073,z+.025],[.012,.022,.043],dark)
    rod(.16,.481,.065,oak,.05)
    for j in range(11):rod(.185+j*.023,.194+j*.023,.062,(88,44,25,16))
    for j in range(3):box([0,-.093+j*.041,z],[.114,.014,.143],wrap)
    box([0,.448,z+.056],[.032,.022,.084],iron)
    box([0,.45,z+.095],[.044,.024,.024],steel)
   if not laser:rod(l-.037,l,.039,dark);rod(l-.009,l,.033,steel);rod(l-.005,l+.001,.022,dark)
 return g.mesh()
def equipment(q):
 if q.prop is not None:
  w,p,F=q.prop;v,t,c=model(w)
  return v@F.T+p,t,c
 typ,t=q.blood
 g=Geometry();rng=np.random.default_rng(483)
 chunk=typ=='Chunk'
 # Two chest shocks versus a single, much broader shoulder hit. Debris flies
 # independently in world space. Contact stains follow the torso, not the camera.
 center=q.p[1]+q.d[1]@A([.13 if chunk else 0,0,.25])
 for j in range(52 if chunk else 29):
  delay=rng.uniform(-.12,.08)+(0 if chunk or j<15 else .38)
  age=t*.095-delay
  sp=rng.uniform([-1.24,-1.76,.65],[1.58,1.68,3.3])*(1 if chunk else .75)
  loc=A([.085,-.054,1.26])*q.scale+sp*age;loc[2]-=5*age**2
  size=rng.uniform(.012,.054 if chunk else .033)*max(.17,1-age*.62)
  color=(int(rng.integers(104,193)),13,8,15)
  if age<0 or age>.87:continue
  if loc[2]<0:loc[2]=.012;size*=.56
  g.box(loc,[size*.73,size*1.8,size],color,rot(*sp*angle(t)))
 for j in range(18 if chunk else 10):
  off=rng.uniform([-.084,-.194,-.126],[.084,.19,.12])
  c=center+q.d[1]@off
  g.tube(c,.034,.108,(123 if j%3 else 65,10,7,8),7,.019,q.d[1])
 if chunk:
  rim=q.p[5]+.83*(q.p[6]-q.p[5])
  for i in range(16):
   off=rng.uniform(-.052,.052,3)
   g.tube(rim+off,.046,.085,(138 if i%3 else 68,16,11,10),6,.027,rot(39*i,26*i))
 land=16 if chunk else 9
 if t>=land:
  # Flattened droplets grow into the terminal pool, restricted to death clips.
  r=min(.55,.173*(t-land+1))
  for j in range(23):
   a=j*2.394;u=r*(j/23)**.5
   g.tube([u*cos(a),(.32 if chunk else -.37)+u*sin(a),.009],r*(.39 if j<12 else .22),.013,(83+j%4*4,9,5,13),10,turn=rot(90))
 return g.mesh()
def angle(t):return t*26
