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
 handle(walnut if w=='pistol223' else coal)
 if w=='pistol223':
  panel([(-.022,-.03),(.019,-.041),(-.006,-.116),(-.026,-.132),(-.077,-.127),(-.074,-.082)],.06,walnut,.008)
  for j in range(3):
   cable([[-.03,-.053,-.091+j*.014],[-.031,-.026,-.096+j*.014]],.0027,oak)
  for side in (-1,1):pin(side*.031,-.041,-.105,.008,brass)

 start=len(g.v)
 if w=='smg10':
  # Broad stepped receiver, characteristic cooling ribs, exposed fasteners,
  # side return pipe, bright circular rear assembly, bowed box magazine.
  green=(92,99,87,41)
  panel([(-.113,.061),(-.098,.205),(.213,.221),(.314,.185),(.326,.061),(.283,.035),(.007,.045)],.106,green,.012)
  box([0,.225,.147],[.133,.145,.119],iron)
  for j in range(4):box([0,.17+.043*j,.155],[.137,.016,.13],steel if j<3 else green,rot(-4))
  for side in [1,-1]:
   pin(side*.061,-.057,.139,.057,dark,.031);pin(side*.082,-.057,.139,.043,steel,.016);pin(side*.092,-.057,.139,.021,iron)
   cable([[side*.069,-.039,.138],[side*.069,.074,.138],[side*.069,.091,.149],[side*.069,.092,.207],[side*.043,.094,.219]],.012,nickel)
   box([side*.059,.178,.079],[.016,.207,.022],dark)
   for j in range(3):pin(side*.071,.103+j*.044,.074,.007,nickel)
  box([0,.193,.041],[.083,.111,.053],iron)
  panel([(.143,.037),(.222,.031),(.232,-.057),(.277,-.145),(.258,-.168),(.192,-.166),(.153,-.073)],.067,(86,79,64,34),.007)
  for side in [-1,1]:
   for j in range(3):
    o=.163+.019*j
    cable([[side*.034,o,.012],[side*.034,o+.006,-.066],[side*.034,o+.041,-.148]],.005,dark)
  rod(.298,.357,.065,blue,.053);rod(.35,l,.038,iron);muzzle(.037)
  box([0,.322,.224],[.023,.025,.075],dark,rot(-10))
  box([0,-.069,.211],[.093,.054,.019],iron)
 elif w in ('pistol','pistol223','plasmaPistol'):
  if w=='pistol':
   panel([(-.055,.05),(-.036,.155),(.265,.154),(.306,.119),(.272,.06),(.06,.054)],.071,blue,.008)
   rod(-.06,l,.039,iron);muzzle(.04)
   box([0,.112,.166],[.081,.314,.026],(79,68,63,54))
   for j in range(9):rod(.141+.014*j,.152+.014*j,.029,brass if j%3 else walnut,dz=-.071)
   for side in [-1,1]:
    pin(side*.041,.077,.094,.04,steel,.018);pin(side*.053,.077,.094,.023,coal)
    cable([[.049*side,.102,.083],[.049*side,.193,.083]],.009,nickel)
   rod(.27,.31,.022,iron,dz=-.064)
  elif w=='pistol223':
   rod(-.07,.134,.059,blue);rod(.109,l,.045,(80,83,89,55));muzzle(.047)
   rod(.117,l-.015,.029,steel,dz=-.068)
   box([0,.196,.045],[.084,.168,.068],iron)
   for side in [-1,1]:
    pin(side*.043,.039,.102,.056,dark,.049)
    for j in range(4):pin(side*.069,.039+.033*cos(j*1.57),.102+.033*sin(j*1.57),.012,steel)
    box([.05*side,.207,.148],[.009,.101,.014],coal)
    for j in [0,1]:pin(side*.047,.141+j*.049,.023,.011,(235,33,16,11))
   box([0,.303,.177],[.013,.02,.034],dark)
  else:
   box([0,.137,.068],[.095,.285,.07],dark)
   for j in range(7):rod(-.058+j*.021,-.041+j*.021,.045,brass if j%2 else bronze)
   rod(.081,l,.079,blue);rod(l-.056,l,.084,steel);rod(l-.009,l+.002,.061,dark);rod(l,l+.003,.029,(202,235,187,33))
   for side in [-1,1]:
    box([side*.077,.195,.114],[.011,.098,.043],dark)
    box([side*.084,.195,.114],[.01,.086,.019],(41,239,53,22))
    for j in range(3):box([side*.072,.265+j*.022,.104],[.025,.012,.065],brass,rot(-21))
   box([0,.18,.195],[.044,.11,.045],coal)
   rod(.093,.281,.035,steel,dz=.12);rod(.242,.293,.042,dark,dz=.12);rod(.29,.295,.025,(193,121,247,42),dz=.12)
 else:
  laser=w=='laserRifle';shot=w=='combatShotgun'
  tint=dark if shot or laser else walnut
  panel([(-b,z-.080),(-b+.008,z+.016),(-.155,z+.039),(-.062,z+.039),(-.036,z-.006),(-.102,z-.031),(-.168,z-.075)],.075,tint,.011)
  box([0,-b,z-.034],[.077,.021,.101],dark,rot(-4))
  panel([(-.132,z-.015),(-.084,z+.062),(.144,z+.063),(.233,z+.03),(.186,z-.029),(-.014,z-.034)],.09,blue,.009)
  if laser:
   rod(.09,l,.052,(152,147,106,62));rod(l-.057,l,.058,iron);rod(l-.014,l+.001,.032,(243,60,31,15))
   box([0,.069,z+.014],[.131,.216,.122],(223,162,46,37))
   for j in range(3):box([0,-.024+.089*j,z+.017],[.145,.016,.139],dark)
   for j in range(6):port(.051,.296+j*.096,z,.034,.027)
   rod(-.158,.058,.039,steel,dz=.121)
   for side in [-1,1]:
    x=.071*side
    pin(x*.82,.045,z+.025,.029,iron,.037)
    # Return loop on the inboard side. The charging handle sits outside.
    if side==1:
     cable([[x,.039,z+.069],[x,-.054,z+.108],[.032,-.12,z+.119]],.011,nickel)
     continue
    cable([[x,-.04,z+.128],[x,-.127,z+.128],[x,-.231,z+.05],[x,-.215,z-.027],[x,-.166,z-.066],[x,-.055,z-.056],[x,.047,z-.041]],.013,dark)
    for j in range(6):box([x,-.148+j*.035,z+.122],[.012,.009,.055],brass)
   box([0,.354,z-.01],[.076,.145,.071],iron)
  elif shot:
   rod(-.26,.277,.043,steel);rod(.17,.646,.048,iron);rod(.65,l,.035,steel);muzzle(.036)
   for j in range(6):port(.046,.26+j*.069,z+.016,.025,.021)
   panel([(-.252,z-.025),(-.177,z-.024),(-.18,z-.197),(-.252,z-.197)],.075,dark)
   box([0,-.216,z-.19],[.083,.085,.025],iron)
   box([0,.387,z-.038],[.071,.269,.039],dark)
   for j in range(10):box([0,.28+.024*j,z-.051],[.079,.012,.021],blue)
   tube([0,.549,z-.048],.022,.219,steel)
   for j in range(3):box([0,.031+.045*j,z+.006],[.098,.025,.015],dark)
  else:
   rod(.128,l,.024,(56,61,64,64),.021);muzzle(.033)
   rod(.142,.502,.054,shade,.045)
   for j in range(13):rod(.165+.023*j,.176+.023*j,.056-j*.00068,walnut if j%4 else oak)
   for side in [-1,1]:
    for j in range(4):
     cable([[.037*side,-.256,z-.066+j*.019],[.038*side,-.175,z-.037+j*.018],[.037*side,-.14,z-.022+j*.009]],.003,(124,69,43,17))
    pin(side*.034,.445,z+.093,.034,blue,.017)
   for j in range(3):
    y=-.182+j*.038
    tube([0,y,z+.011],.054,.014,tan if j!=1 else wrap,10,turn=rot(12 if j==2 else -14))
   box([0,.447,z+.057],[.031,.023,.072],iron)
   box([0,.449,z+.113],[.074,.021,.014],steel)
   box([0,l-.065,z+.027],[.02,.023,.038],dark)
 # Separate rails, retaining screws and worn paint strips remain legible
 # under isometric downsampling. Their locations stay in the prop frame.
 if w in ('pistol','pistol223','plasmaPistol','smg10'):
  if w=='pistol':
   rod(.09,.269,.021,coal,dz=-.093)
   for j in range(10):
    rod(.102+j*.016,.112+j*.016,.028,oak if j%2 else walnut,dz=-.095)
   rod(.262,.296,.029,iron,dz=-.089);rod(.295,.299,.021,dark,dz=-.089)
   for side in (-1,1):
    box([side*.046,.129,.078],[.015,.227,.012],steel)
    box([side*.042,.125,.133],[.015,.247,.009],nickel)
    box([side*.045,-.019,.11],[.017,.067,.028],coal)
    for j in range(3):pin(side*.051,-.038+j*.022,.107,.007,steel)
    pin(side*.053,.221,.085,.014,coal)
    pin(side*.055,.221,.085,.006,steel)
    box([side*.042,.044,.061],[.016,.121,.013],blue)
  elif w=='pistol223':
   for side in (-1,1):
    for j in range(4):
     box([side*.059,.013+.023*j,.144],[.014,.013,.038],iron,rot(8))
    pin(side*.063,.046,.10,.013,steel)
    box([side*.042,.224,.139],[.009,.174,.007],nickel)
    box([side*.048,.184,.028],[.011,.135,.021],dark)
    pin(side*.05,.238,.032,.007,iron)
   rod(.286,.359,.023,iron,dz=-.066)
   rod(.348,.36,.016,dark,dz=-.066)
  elif w=='plasmaPistol':
   for side in (-1,1):
    box([side*.069,.196,.151],[.012,.128,.009],steel)
    pin(side*.061,.077,.118,.019,iron,.024)
    for j in range(4):
     box([side*.042,.08+j*.043,.027],[.014,.009,.035],iron,rot(-16))
   for j in range(3):rod(.106+j*.081,.111+j*.081,.08,iron)
   rod(.318,.356,.086,iron);rod(.342,.351,.087,steel)
  else:
   for side in (-1,1):
    box([side*.057,.037,.086],[.011,.183,.012],coal)
    pin(side*.076,-.054,.139,.049,iron,.026)
    pin(side*.096,-.054,.139,.026,dark,.02)
    pin(side*.11,-.054,.139,.014,steel,.011)
    for j in range(3):
     pin(side*.062,.008+j*.04,.102,.009,nickel)
     box([side*.044,.161+j*.022,-.039],[.011,.012,.108],coal,rot(9))
   rod(.28,.342,.06,iron)
   rod(.311,.319,.063,steel)
 else:
  for side in (-1,1):
   x=side*.049
   for j in range(3):
    pin(x,.006+j*.055,z+.022,.011,coal)
    pin(x*1.09,.006+j*.055,z+.022,.005,steel)
   box([x,.057,z+.044],[.008,.156,.006],steel)
   box([x,.072,z-.002],[.008,.136,.008],dark)
   if laser:
    # Brass spare lead above the wrist channel.
    cable([[side*.058,.089,z+.063],[side*.06,.066,z+.101],[side*.047,-.032,z+.129],[side*.04,-.119,z+.081]],.011,coal)
    pin(side*.083,.068,z+.018,.027,iron,.018)
    pin(side*.093,.068,z+.018,.015,steel,.01)
    for m in range(4):box([side*.076,.105+m*.015,z+.034],[.012,.007,.032],walnut,rot(-18))
   elif shot:
    for m in range(3):box([side*.041,-.239+.021*m,z-.113],[.011,.009,.117],iron)
    for m in range(4):pin(side*.047,.18+.098*m,z-.033,.006,nickel)
    box([side*.043,-.184,z+.028],[.01,.128,.007],steel)
   else:
    box([side*.05,.054,z+.024],[.011,.085,.02],iron)
    pin(.06*side,.069,z+.025,.012,nickel)
    for m in range(3):
     box([side*.047,-.072+.027*m,z+.026],[.006,.012,.043],coal,rot(11))
    cable([[side*.04,-.264,z-.05],[side*.04,-.208,z+.006],[side*.037,-.142,z+.017]],.003,tan)
    for m in range(5):
     box([side*.04,-.237+m*.033,z-.025+m*.009],[.007,.018,.005],shade,rot(22))

 v,t,c=g.mesh()
 if w in ('smg10','pistol','pistol223','plasmaPistol'):
  # Profiles indexed from the top of the tang. Raise non-bore fittings too.
  v[start:,2]+=.032


 return v,t,c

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
