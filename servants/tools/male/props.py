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
# Visual endpoints on the generic rifle, in the existing grip coordinate system.
# Review only. Keep arms.length, poses and saved markers fixed.
RIFLE_HEEL = -.237
RIFLE_TIP = .759
RIFLE_ACTION_END = .350
RIFLE_WOOD_END = .622

def model(w,skin=None):
 # The three inventory IDs share the approved Vault sidearm mesh, including
 # the material array. Only historical callers request the Vault override.
 if w in ('pistol','pistol223','plasmaPistol'):w='pistol'
 return _model(w,w=='huntingRifle' and skin=='Vault')

@lru_cache(None)
def _model(w,vault_rifle):
 g=Geometry();tube=g.tube;box=g.box;l=length[w];b=back[w];z=bore[w]
 brass=(170,109,61,39);nickel=(161,166,161,65);coal=(37,38,38,29);blue=(53,61,69,59)
 tan=(177,134,91,11);walnut=(95,46,28,30);shade=(58,32,26,20)
 axisZ=z-(.032 if w in ('smg10','pistol','pistol223','plasmaPistol') else 0)
 def rod(a,b,r,mat,r2=None,dz=0):tube([0,(a+b)/2,axisZ+dz],r,b-a,mat,16,r2)
 def cable(points,r,col,n=9,r2=None):
  pts=A(points);tang=np.gradient(pts,axis=0);rings=[]
  X=hands.plane(A([1.,0.,0.]),unit(tang[0]))
  for j,(p,v) in enumerate(zip(pts,tang)):
   v=unit(v);X=hands.plane(X,v);Y=np.cross(X,v)
   a=np.arange(n)*2*np.pi/n
   ring=p+(r if r2 is None else r+(r2-r)*j/(len(pts)-1))*(X*np.cos(a)[:,None]+Y*np.sin(a)[:,None])
   if rings:
    old=rings[-1]
    for i in range(n):g.face([old[i-1],old[i],ring[i],ring[i-1]],col)
   rings.append(ring)
  g.face(rings[0],col);g.face(rings[-1][::-1],col)
 def panel(path,width,col,bevel=.005):
  # Bevel the stock and receiver profiles. Convex winding around a local YZ outline.
  u=A(path);center=np.mean(u,axis=0)
  inset=u+np.stack([unit(center-p) for p in u])*bevel
  for side in [-1,1]:
   a=[A([side*(width/2-bevel),*p]) for p in u]
   c=[A([side*width/2,*p]) for p in inset]
   for i in range(len(a)):
    g.face([a[i-1],a[i],c[i],c[i-1]],col)
    g.face([c[i-1],c[i],A([side*width/2,*center])],col)
    if side==1:g.face([a[i-1],a[i],a[i]*[-1,1,1],a[i-1]*[-1,1,1]],col)
 def pin(x,y,z,r,mat,depth=.008):
  tube([x,y,z],r,depth,mat,12,turn=rot(z=90))
 def port(x,y,h,dy,dz):
  for side in [-1,1]:
   a=np.arange(14)*np.pi/7
   rim=np.stack([np.full(14,side*x),y+dy*np.cos(a),h+dz*np.sin(a)],1)
   lip=rim.copy();lip[:,0]*=.98;lip[:,1:]=lip[:,1:]*1.17-A([y,h])*.17
   for j in range(14):g.face([lip[j-1],lip[j],rim[j],rim[j-1]],steel if j>7 else dark)
   g.face(rim,(14,16,16,4))
 def muzzle(r):
  rod(l-.029,l,r,steel);rod(l-.003,l+.0001,r*.75,(8,9,8,6))
 def handle(mat=coal):
  cap=.082 if w in ("pistol","pistol223","plasmaPistol","smg10") else .118
  cable([[0,-.033,-.109],[0,-.028,-.081],[0,0,0],[0,cap*.29,cap]],.026,mat,r2=.023)
  for i in range(6):
   v=-.092+i*.017
   tube([0,v*.313,v],.0265,.005,shade if mat==walnut else dark,12,turn=rot(73))
  tube([0,-.034,-.109],.03,.014,iron,12,turn=rot(72))
  cable([[0,.004,-.03],[0,.067,-.029],[0,.088,-.008],[0,.089,cap]],.006,iron)
  cable([[0,.046,.048],[0,.048,.018],[0,.061,.009]],.005,nickel)
 if w=='pistol' or vault_rifle:
  from r14.profiles14 import design
  return design(g,w,l,z,b,cable)
 if w=='spear':
  rod(-b,.686,.018,walnut,.0185)
  for i in [-1,1]:
   cable([[.013*i,-b,.005],[.014*i,-.51,.007],[.013*i,.40,.008],[.014*i,.65,.006]],.003,oak)
  for y0,num in [(-1.06,11),(-.69,8),(-.35,5),(.16,17),(.515,6)]:
   for j in range(num):
    y=y0+j*.020
    tube([0,y,0],.0215,.021,[shade,oak,(114,69,46,17),dark,walnut][j%5],12,turn=rot(7 if j%3 else -9))
  for j in range(4):
   y=.592+j*.081
   h=.076-j*.009
   for side in [-1,1]:
    # Ridged asymmetric obsidian barbs with a pale chipped cutting edge.
    a=A([side*.023,y+.028,.002]);d=A([0,y-.039,h]);tip=A([0,min(l,y+.187),.012]);e=A([0,y+.012,-h*.75])
    g.face([a,tip,d],blue if j%2 else iron);g.face([a,e,tip],dark)
    g.face([d,tip,blend(d,a,.155)],nickel);g.face([tip,e,blend(e,a,.18)],steel)
    g.face([a,d,e],dark)
  rod(.59,l,.024,iron,.001)
  for j in range(6):
   tube([0,.417+j*.015,0],.029,.015,wrap if j%2 else shade,12,turn=rot(12))
  for i in [1,-1]:
   p=A([[i*.02,.443,0],[.033*i,.456*i*.11+.43,-.063],[.02*i,.43+i*.089,-.112],[.056*i,.425+i*.191,-.145]])
   for j in range(3):
    a=A([.005,.016,.009])*(1-.19*j)
    g.face([p[j]-a,p[j]+a,p[j+1]+a,p[j+1]-a],(155,151,128,10) if j%2 else (116,110,90,12))
  return g.mesh()
 if w=='huntingRifle':
  # One profile for the three held items. The stock narrows towards the
  # sleeve while retaining the deep heel seen in the broadside sprites.
  # The plate shader has a fixed highlight exponent. Its fourth material
  # channel controls specular strength. Use a dull ochre stock and muted
  # warm greys, including the top rail and muzzle, under the standard lights.
  maple=(182,144,81,4);grain=(153,117,68,3)
  action=(124,126,118,6);rail=(93,95,90,5);liner=(73,74,69,5)
  barrel=(101,104,97,6);sight=(54,54,53,4)
  end=RIFLE_ACTION_END; nose=RIFLE_WOOD_END; tip=RIFLE_TIP
  previous=None
  for y,r,top,base in [(RIFLE_HEEL,.026,-.019,-.184),
                       (-.198,.021,.013,-.121),(-.159,.021,.005,-.063),
                       (-.117,.018,.003,-.043),(-.051,.019,.003,-.026)]:
   # Octagonal stock sections, with small flats on the upper and lower edges.
   a=z+top; d=z+base
   ring=A([[-r+.006,y,d],[r-.006,y,d],[r,y,d+.007],[r,y,a-.007],
           [r-.006,y,a],[-r+.006,y,a],[-r,y,a-.007],[-r,y,d+.007]])
   if previous is None:g.face(ring,grain)
   else:
    for i in range(8):
     g.face([previous[i-1],previous[i],ring[i],ring[i-1]],grain if i in (0,1,2) else maple)
   previous=ring
  g.face(previous[::-1],maple)
  box([0,RIFLE_HEEL,z-.101],[.053,.010,.165],grain,rot(-3))
  # Shorten the exposed end of the grip without moving its contact.
  cable([[0,-.013,-.041],[0,0,0],[0,.028,z]],.023,grain)
  # The action extends forward to the support hand, with a short raised
  # spine and a narrow side strip.
  panel([(-.068,z-.018),(-.026,z+.033),(.104,z+.037),(end,z+.025),
         (end+.014,z-.033),(.100,z-.054),(.004,z-.044)],.056,action,.006)
  box([0,.086,z+.035],[.043,.144,.010],rail)
  for side in (-1,1):
   pin(.029*side,.053,z-.012,.007,sight)
   box([side*.028,.202,z+.003],[.003,.168,.008],liner)
  # Fit the front colour break independently of the overall length.
  panel([(end-.010,z+.024),(nose-.012,z+.019),(nose+.006,z-.006),
         (nose-.013,z-.033),(end+.026,z-.045),(end-.014,z-.036)],.069,maple,.007)
  rod(nose-.025,tip-.013,.015,barrel,.0125)
  rod(tip-.021,tip,.016,barrel)
  rod(tip-.002,tip+.0001,.010,(18,18,17,1))
  box([0,tip-.027,z+.018],[.009,.012,.014],sight)
  # Dull the varnish on the narrow stock and fore-end bevels. Assign
  # pigment in local space so the same material follows every rotation.
  v,faces,materials=g.mesh()
  edges=v[faces[:,1:]]-v[faces[:,:1]]
  normals=np.cross(edges[:,0],edges[:,1])
  bevel=np.abs(normals[:,2])>.35*np.linalg.norm(normals,axis=1)
  for colour,matte in [(maple,(140,108,62,2)),(action,(99,101,94,4))]:
   materials[bevel & (materials==colour).all(axis=1)]=matte
  return v,faces,materials
 if w=='smg10':
  gunmetal=(102,119,110,43);edge=(153,166,153,49);relief=(50,62,58,31)
  handle(relief)
  # Stepped cover, a recessed bolt and paired sights. The barrel remains
  # on the projected muzzle axis and the guard is open behind the well.
  panel([(-.054,z-.057),(-.054,z+.053),(-.028,z+.076),(.335,z+.076),(.353,z+.063),(.353,z-.07),(.166,z-.079)],.091,gunmetal)
  box([0,.146,z+.076],[.093,.357,.012],edge)
  box([0,.186,z-.072],[.094,.125,.046],relief)
  box([0,.316,z+.093],[.049,.074,.022],gunmetal)
  box([0,.323,z+.111],[.037,.035,.022],edge)
  box([0,-.008,z+.09],[.069,.041,.022],relief)
  for side in [-1,1]:
   box([side*.046,.138,z+.027],[.005,.308,.022],dark)
   box([side*.047,.139,z+.045],[.006,.31,.009],edge)
   box([side*.049,.04,z+.029],[.012,.065,.025],steel)
   box([side*.045,.213,z-.036],[.008,.238,.011],edge)
   pin(.047*side,.065,z-.019,.012,relief,.014)
   for j in range(4):box([side*.047,.202+j*.023,z-.008],[.008,.009,.024],relief,rot(-11))
   box([side*.046,.327,z-.005],[.005,.013,.12],relief)
  # The lower third of the box curves forward, with narrow pressed ribs.
  def arc(t):return .184+.10*t**2,z-.086-.266*t+.038*t**3
  for j in range(8):
   a=j/8;b=(j+1)/8
   y0,z0=arc(a);y1,z1=arc(b)
   panel([(y0-.037,z0),(y0+.038,z0),(y1+.038,z1),(y1-.037,z1)],.061,relief,.001)
   for side in [-1,1]:
    for offset in [-.021,.009]:
     cable([[side*.031,y0+offset,z0],[side*.031,y1+offset,z1]],.006,edge,6)
  box([0,.284,z-.314],[.062,.082,.018],relief,rot(35))
  tube([0,l-.003,z],.03,.005,relief,14)
  tube([0,l-.001,z],.022,.002,(10,12,12,2),14)
  return g.mesh()
 raise ValueError('Unsupported visual '+w)

def equipment(q):
 if q.prop is not None and getattr(q,"accessory",None):return q.accessory(q)
 if q.prop is not None:
  w,p,F=q.prop;v,t,c=model(w,q.name)
  return v@F.T+p,t,c
 typ,t=q.blood
 g=Geometry();rng=np.random.default_rng(483)
 chunk=typ=='Chunk'
 # Short airborne transients only. The persistent wound belongs to the skin.
 if chunk and 15<=t<=19:
  # The last two small pieces leave the torn side at release.
  age=min(2,t-15)
  for sign in (-1,1):
   # Debris separates at the rolling shoulder and keeps its world
   # position once it lands, independent of subsequent hip motion.
   edge=A([.295+sign*(.366+.041*age),.832+age*.047-sign*.16,.043+.158*(1-age/2)])*q.scale
   for j in range(6):
    g.tube(edge+[.021*(j%3-1),.024*(j//3),.008*sin(j)],.024,.05,(108+j*6,17,13,7),6,.014,rot(15*j,22,39*sign))
 for j in range(56 if chunk else 42):
  delay=rng.uniform(-.142,.065)+(0 if chunk or j<21 else .38)
  age=t*.095-delay
  sp=rng.uniform([-.76,-1.25,.2],[1.32,.87,2.24])*(1 if chunk else .71)
  origin=A([.161,-.233,1.265]) if chunk else A([-.021,-.303,1.285])
  loc=origin*q.scale+sp*age;loc[2]-=5*age**2
  if not chunk and age<.18:loc[0]+=(1 if j%2 else -1)*(.154+age*.79)
  size=rng.uniform(.013,.052 if chunk else .032)*max(.21,1-age*.73)
  if age<0 or age>.71 or loc[2]<.053:continue
  g.box(loc,[size*.73,size*1.7,size],(117+j%5*8,13,8,10),rot(*sp*(t*26)))
 if not g.t:return np.empty((0,3),'f'),np.empty((0,3),'i'),np.empty((0,4),'uint8')
 return g.mesh()
