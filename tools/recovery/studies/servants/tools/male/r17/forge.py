"""Editable patterns in metres in the R16 bind frame. Each group rides a
rigid mount, including the two half-angle shoulder and knee mounts."""
from rig import *
iron=(118,123,127,201);bright=(150,154,156,201);rim=(185,187,183,201)
oxide=(74,76,78,202);black=(42,36,34,203);leather=(65,47,37,203)
brass=(132,120,91,202);shadow=(31,27,25,203)
green=(65,79,45,204);field=(81,94,60,204);moss=(45,53,34,204)
def shade(c,k):return (*np.clip(np.rint(A(c[:3])*k),0,255).astype(int),c[3])
def power(a,k):return np.sign(a)*np.abs(a)**k
class Pattern:
 def __init__(self,q,name):
  self.bind=np.linalg.inv(q.bind)[:,:3,3]
  self.name=name;self.pieces=[];self.n=0;self.f=[];self.c=[];self.groups=[]
  self.mount(1)
  self.make()
  self.v=np.vstack(self.pieces);self.tri=np.vstack(self.f).astype('i');self.color=np.vstack(self.c).astype('uint8')
  self.groups=A(self.groups)
  if name=='Combat':
   # Seat the stock on the inside of the right upper shell and set
   # its supporting strap into the same channel.
   x,y,z=self.v.T
   clip=np.clip((z-1.195)/.06,0,1)*np.clip((1.465-z)/.07,0,1)
   pad=np.clip((y-.137)/.043,0,1)*np.exp(-((x-.13)/.077)**4)
   y-=(self.groups==1)*clip*pad*.039
  self.pivot={i:np.where(self.groups==i)[0] for i in np.unique(self.groups)}
  assert np.isfinite(self.v).all() and self.tri.max()<len(self.v)
  self.lower=np.isin(self.groups[self.tri[:,0]],[12,13,14,16,17,18,33,37])
  self.cut={}
 def mount(self,i):self.m=i
 def grid(self,v,c,wrap=True):
  a,b,_=v.shape;idx=np.arange(a*b).reshape(a,b)+self.n
  L=idx[:-1];R=idx[1:]
  t=np.stack([L,np.roll(L,-1,1),np.roll(R,-1,1),R],2)
  if not wrap:t=t[:,:-1]
  ts=np.stack([t[:,:,[0,1,2]],t[:,:,[0,2,3]]],2)
  self.f.append(ts.reshape(-1,3))
  cs=np.broadcast_to(A(c).reshape(-1,1,1,4),(*ts.shape[:3],4))
  self.c.append(cs.reshape(-1,4));self.pieces.append(v.reshape(-1,3))
  self.n+=a*b;self.groups.extend([self.m]*(a*b))
 def rings(self,p,rows,c,T=None,k=1,n=24):
  a=np.arange(n)*np.pi*2/n
  cs=power(np.cos(a),k);sn=power(np.sin(a),k)
  v=[]
  for z,x,y,*off in rows:
   dx,dy=off or [0,0];v.append(np.stack([x*cs+dx,y*sn+dy,np.full(n,z)],1))
  v=A(v)
  self.grid((v@T.T if T is not None else v)+p,c)
 def dome(self,p,r,c,T=None,k=1,steps=9,n=18):
  self.rings(p,[(z*r[2],u*r[0],u*r[1]) for z,u in power(np.stack([np.sin(np.linspace(-1.57,1.57,steps)),np.cos(np.linspace(-1.57,1.57,steps))],1),k)],c,T,k,n)
 def block(self,p,r,c,T=None):self.dome(p,A(r)/2,c,T,.24,6,12)
 def cord(self,pts,r,c,n=7):
  pts=A(pts);D=np.gradient(pts,axis=0);a=np.arange(n)*np.pi*2/n
  V=unit(np.cross(D[0],np.eye(3)[np.argmin(abs(D[0]))]));rows=[]
  for p,d in zip(pts,D):
   Y=unit(np.cross(d,V));V=unit(np.cross(Y,d))
   rows.append(p+r*(V*np.cos(a)[:,None]+Y*np.sin(a)[:,None]))
  self.grid(A(rows),c)
 def nail(self,p,d,r=.011,h=.0):
  T=align([0,0,1],d)
  self.rings(p,[(-.008,r*1.23,r*1.23),(.002,r*1.26,r*1.26),(.006,r,r),(.011+h,.001,.001)],
   [oxide,iron,bright if h else oxide],T,n=10)
 def waist(self):
  self.mount(0)
  c=black if self.name!='Leather' else moss
  self.rings([0,.008,1], [(-.041,.18,.157),(-.032,.19,.162),(-.026,.188,.16),(.018,.182,.16),(.023,.185,.161),(.031,.176,.154)],
   [black,shade(c,1.55),c,shade(c,1.56),black],k=.89)
  self.block([0,.169,.996],[.098,.024,.063],iron)
  self.block([0,.183,.996],[.077,.009,.044],c)
  self.block([-.02,.19,.992],[.041,.009,.009],brass)
  for a in np.arange(-2.88,3.05,.43):
   if abs(a)<.33:continue
   self.dome([.19*power(sin(a),.89),.008+.161*power(cos(a),.89),.996],[.008]*3,brass,n=8,steps=5)
 def shell(self,p,r,c,s):
  # Pressed breast with a scooped neck opening and turned-under edge.
  f=lambda a,b:np.sign(a)*abs(a)**b
  rings=[]
  for angle in np.linspace(-1.565,1.565,13):
   a=np.arange(32)*np.pi/16
   u=f(np.cos(a)*np.cos(angle),.67);v=f(np.sin(a)*np.cos(angle),.75)
   w=np.full_like(a,f(sin(angle),.64))
   rings.append(np.stack([r[0]*u,r[1]*v-.038*s*u-.008*w,r[2]*w+.016*s*u*np.maximum(0,w)**2],1)+p)
  self.grid(A(rings),c)
  for dx,dz in [(-.07,-.071),(.055,-.064),(-.063,.064),(.058,.078)]:
   self.nail(A(p)+[dx*s,r[1]-.038*dx/.102-.004,dz],[.35*s,1,0],.006)
 def metal(self):
  self.mount(1)
  self.rings([0,-.004,0],[(1.07,.16,.15),(1.21,.201,.164),(1.34,.209,.168),(1.461,.205,.158),(1.514,.128,.133)],leather,k=.97)
  self.rings([0,.003,1.483],[(-.016,.166,.155),(.022,.142,.134),(.037,.12,.114),(.042,.117,.11)],[(100,68,42,203),leather,brass])
  self.cord([[.201*sin(a),-.188*cos(a),1.235] for a in np.linspace(-1.6,1.6,30)],.012,oxide)
  for i in (0,1):
   self.mount(20 if not i else 1)
   z=1.026+i*.112
   self.rings([0,.001,z],[(.001,.168+i*.018,.161),(.01,.18+i*.021,.172),(.014,.182+i*.021,.173),(.116,.197+i*.017,.178),(.122,.199+i*.017,.179),(.13,.186+i*.017,.172)],
    [oxide,bright,shade(iron,.91),oxide,black],k=.89)
   self.cord([[0,.175,z+.008],[0,.182,z+.11]],.004,oxide)
   for a in [-2.7,-1.15,-.16,.17,1.15,2.7]:
    self.nail([(.19+i*.02)*power(sin(a),.89),.176*power(cos(a),.89),z+.055],[sin(a),cos(a),0],.007)
  self.mount(1)
  self.dome([0,-.143,1.335],[.201,.055,.163],iron,k=.46)
  self.cord([[0,-.2,1.2],[0,-.2,1.47]],.005,oxide)
  for z in (1.273,1.435):self.block([0,-.201,z],[.093,.015,.022],oxide)
  for s in (1,-1):
   self.mount(1)
   self.shell([s*.103,.115,1.357],[.103,.077,.135],(132,136,137,201),s)
   self.cord([[.005*s,.198,1.232],[.005*s,.229,1.308],[.005*s,.228,1.398],[.005*s,.196,1.457]],.005,oxide)
   self.cord([[.142*s,-.16,1.379],[.147*s,-.117,1.498],[.139*s,-.043,1.538],[.135*s,.061,1.502],[.148*s,.123,1.437]],.03,iron)
   for z in [1.15,1.245,1.35]:
    x=.2 if z<1.2 else .224
    self.cord([[s*(x-.048),-.137,z],[s*x,-.067,z],[s*x,.045,z],[s*(x-.041),.121,z]],.015,black)
    self.block([s*x,-.028,z],[.014,.047,.034],oxide)
   self.pad(s)
  self.mount(10)
  self.brace(-1,True)
 def pad(self,s):
  name=self.name
  self.mount(25 if s==1 else 29)
  p=self.bind[5 if s==1 else 9]+[s*.025,.019,(-.004 if name=='Jacket' else .018)]
  metal=name=='Metal';c={'Metal':bright,'Leather':(67,74,45,204),'Combat':field,'Jacket':(52,49,45,203)}[name]
  e=rim if metal else shade(c,1.58)
  T=rot(y=s*(27 if metal else 34))
  if metal:p+=A([-.026*s,-.007,.009])
  scale=.90 if metal else .79 if name=='Jacket' else .97
  def at(x,y,z):return p+T@A([s*x,y,z])*scale
  if metal:
   # Two sliding courses. The upper fan breaks over a narrow rolled
   # rim, revealing the darker edge of the lower half-shell.
   self.rings(at(.035,0,-.079),[(-.018,.119,.141),(-.009,.125,.144),(.018,.123,.139),(.061,.106,.119),(.099,.063,.088)],[rim,iron,oxide,oxide],T,k=.84)
   self.rings(p,[(-.044,.136,.151),(-.038,.154,.169),(-.031,.155,.17),(-.025,.146,.164),(.019,.134,.145),(.055,.094,.124),(.077,.061,.098),(.082,.029,.041),(.083,.001,.001)],
    [oxide,rim,oxide,iron,bright,bright,bright,bright],T,k=.71,n=32)
   for a in np.linspace(-2.7,2.7,9):
    self.nail(at(.153*cos(a),.175*sin(a),-.003),T@A([s*cos(a),sin(a),.47]),.01)
   if s<0:
    for y in [-1,1]:self.nail(at(.041,y*.148,.023),T@A([-.23,y,.73]),.017,.128)
   for a,b,h in [(-.074,0,.127),(-.011,0,.169),(.064,0,.139),(.098,-.084,.094),(.095,.084,.089),(.017,-.114,.062),(.013,.12,.069)]:
    self.nail(at(a,b,.09-2.5*a*a-2.4*b*b),T@A([s*a*3,b*5,1]),.019 if s<0 else .011,h*1.23 if s<0 else .019)
   return
  if name=='Combat':
   self.rings(at(.028,0,-.07),[(-.02,.14,.154),(-.01,.146,.158),(.016,.141,.154),(.061,.118,.131),(.092,.071,.088)], [e,c,shade(c,.76),oxide],T,k=.92)
  if name in ('Leather','Combat'):
   self.rings(p,A([[-.052,.147,.169],[-.046,.162,.181],[-.037,.16,.183],[-.032,.15,.176],[.008,.13,.152],[.058,.095,.115],[.075,.064,.094],[.08,.03,.046],[.081,.001,.001]])*scale,
    [moss,shade(c,1.7),shade(c,1.3),c,c,c,c,c],T,k=.71,n=32)
   for angle in np.linspace(-2.6,2.6,7):
    self.nail(at(.146*cos(angle),.168*sin(angle),-.022),T@A([s*cos(angle),sin(angle),.5]),.005)
   if name=='Combat':self.cord([at(0,0,.081),at(.091,0,.065),at(.124,0,.022),at(.15,0,-.031)],.0065,field)
   return
  self.rings(p,A([[-.04,.138,.159],[-.037,.15,.174],[-.031,.153,.176],[-.026,.152,.174],[.014,.144,.16],[.06,.124,.141],[.078,.08,.109],[.087,.035,.046],[.089,.001,.001]])*scale,
   [shadow,e,shade(c,.68),shade(c,.79),shade(c,.85),shade(c,.89),c,c],T,k=.78,n=32)
  for angle in np.linspace(-2.8,2.8,9):
   d=A([s*cos(angle),sin(angle),.32])
   self.nail(at(.149*cos(angle),.169*sin(angle),-.005),T@d,.009 if metal else .005)
 def brace(self,s,metal):
  j=6 if s==1 else 10
  p=self.bind[j];v=self.bind[j+1]-p
  T=align([0,0,-1],v)
  c,e=(iron,bright) if metal else (green,field)
  self.rings(p,[(-.264,.045,.047),(-.255,.053,.054),(-.242,.052,.054),(-.104,.073,.072),(-.094,.077,.076),(-.084,.077,.077),(-.081,.063,.062)],
   [e,oxide,c,e,e,black],T)
  for i in range(3):
   z=-.215+.049*i
   if metal:
    for a in [-.8,.22,1.19]:
     d=A([s*cos(a),sin(a),0])
     self.nail(p+T@(d*(.055+.007*i)+[0,0,z]),T@d,.009,.026 if a<1 else 0)
   else:self.block(p+T@[s*.034,.042,z],[.071,.034,.009],field,T@rot(z=-s*25))
 def boot(self,s):
  j=13 if s==1 else 17
  self.mount(j)
  p=self.bind[j+1];v=self.bind[j]-p
  T=align([0,0,1],v);name=self.name
  metal=name=='Metal'
  c,e=(iron,bright) if metal else (green,field) if name=='Combat' else (black,(69,62,57,203))
  # Profile follows the tibia. Calf relief is offset toward the back.
  def at(x,y,z):return p+T@[s*x,y-.22*z+.006,z]
  self.rings(p,[(z,x,y,0,-.22*z+.006) for z,x,y in [(.011,.065,.082),(.019,.072,.085),(.025,.067,.083),(.106,.065,.08),(.251,.081,.089),(.302,.085,.093),(.308,.089,.097),(.319,.089,.095),(.321,.078,.086)]],
     [e,e,c,c,c,shade(c,.62),e,oxide],T)
  self.cord([at(.073,0,.03),at(.066,0,.12),at(.089,0,.312)],.004,e)
  if metal:
   for i in range(3):
    z=.095+.088*i
    for a in [-.25,.96,1.88]:
     d=A([s*cos(a),sin(a),0])
     self.nail(at((.065+.007*i)*cos(a),(.085+.009*i)*sin(a),z),T@d,.012,.032)
   self.mount(j+1)
   V=rot(z=-s*13)
   self.dome(p+V@[0,-.014,.003],[.057,.069,.05],iron,V,k=.59)
   for y,z,w in [(.037,.008,.065),(.095,-.008,.066),(.146,-.018,.061)]:
    self.dome(p+V@[0,y,z],[w,.056,.042 if y<.13 else .033],c,V,k=.58)
    self.nail(p+V@[0,y,z+(.038 if y<.13 else .03)],V@[0,.28,1],.011,.02)
  elif name=='Combat':
   self.rings(at(0,0,.275),[(-.025,.088,.096),(.014,.092,.098),(.024,.09,.097)],[green,field],T)
   for i in range(4):
    z=.062+i*.052
    self.cord([at((.068+.005*i)*sin(a),(.091+.004*i)*cos(a),z) for a in np.linspace(-1.2,1.2,14)],.006,e)
  elif name=='Jacket':
   self.mount(20+j);self.dome(self.bind[j]+[-s*.01,.011,.002],[.071,.038,.068],(47,43,40,203),k=.68)
 def make(self):
  self.waist()
  for s in [1,-1]:self.boot(s)
  if self.name=='Metal':self.metal()
  else:
   from tailoring import dress
   dress(self)
   if self.name=='Combat':
    self.c=[c.copy() for c in self.c]
    for c in self.c:
     fieldmask=c[:,3]==204
     c[fieldmask,:3]=(c[fieldmask,:3]*[1.018,.976,1.16]).astype(int)
 def pose(self,q):
  v=np.empty_like(self.v);T=q.matrices()@q.bind
  for j,sel in self.pivot.items():
   if j<20:R=T[j,:3,:3];p=T[j,:3,3]
   else:
    b=j-20;parent=0 if b==0 else b-1 if b in (13,17) else 1
    if not b:b=1
    a=T[parent,:3,:3]
    # Swing in the plane of elevation without inheriting humeral roll.
    if b in (5,9):
     base=a@(self.bind[b+1]-self.bind[b]);to=q.p[b+1]-q.p[b]
     delta=Rot.from_matrix(align(base,to)).as_rotvec()*.34
    else:delta=Rot.from_matrix(T[b,:3,:3]@a.T).as_rotvec()*.5
    R=Rot.from_rotvec(delta).as_matrix()@a
    p=q.p[b]-R@self.bind[b]
   v[sel]=self.v[sel]@R.T+p
  f,c,l=self.tri,self.color,self.lower
  if q.blood:
   name,i=q.blood;mode='Entry' if name=='Chest' and i<4 else name
   if mode not in self.cut:
    x,y,z=self.v[self.tri].mean(1).T;g=self.groups[f[:,0]]
    k=.073 if mode=='Entry' else .13
    cut=(x>-.084+.173*((z-1.268)/.169)**2)&(abs(z-1.268)<.175) if mode=='Chunk' else ((x-.052)/k)**2+((z-1.268)/(k*1.13))**2<1
    keep=~(cut&np.isin(g,[1,20]))
    if mode=='Chunk':keep&=g!=6
    self.cut[mode]=f[keep],c[keep],l[keep]
   f,c,l=self.cut[mode]
  return v,f,c,l
