"""Shared weapon curves. Reference profile positions are local to each annotated head.
Reconstruct out-of-plane turns with the front and rear views, constrain in 3D."""
from rig import *
pistols=['pistol','pistol223','plasmaPistol']
weapons=pistols+['huntingRifle','smg10','spear']
length={'huntingRifle':.803,'smg10':.357,'spear':1.014}
back={'huntingRifle':.273,'smg10':.087,'spear':1.076}
bore={'huntingRifle':.126,'smg10':.137,'spear':0}
length.update(pistol=.311,pistol223=.352,plasmaPistol=.377)
back.update(pistol=.06,pistol223=.07,plasmaPistol=.058)
bore.update(pistol=.116,pistol223=.121,plasmaPistol=.13)
for w in pistols:bore[w]+=.032
ppm={'Rifle_Shot1':167,'Rifle_Burst':157,'Rifle_Idle':105,'Rifle_Walk':161,'SMG_Burst':129,'SMG_Walk':165,'Spear_Ref':146,'Spear_Equip':91,'Spear_Thrust':85,'Spear_Walk':111,'Climb_Up':161}
def axis(pitch,yaw=0):
 return rot(pitch,0,yaw)
def fit(q,clip,i,grip,pitch,yaw,amount=.5):
 f=marks[clip]['frames'][i];a=ppm[clip];hand=A(f['grip']);head=A(f['head'])
 tip=f.get('tip',f.get('muzzle'))
 # E camera = (y, .38268*x - .92388*z). Use one constant scale per sheet.
 if tip and 'Equip' not in clip:
  v=A(tip)-hand;dx=-sin(radians(yaw))*np.linalg.norm(v)
  dz=(dx*sin(e)-v[1])/cos(e)
  angle=np.rad2deg(np.arctan2(dz,np.hypot(dx,v[0])))- (10 if 'SMG' in clip else 5 if 'Rifle' in clip else 0)
  pitch=blend(pitch,np.clip(angle,pitch-11,pitch+11),amount)
 point=q.landmarks()['head'];delta=(hand-head)*q.scale/a
 guess=point+A([0,delta[0],((grip[0]-point[0])*sin(e)-delta[1])/cos(e)])
 adjust=np.clip(guess-grip,[-0.,-.13,-.12],[0,.13,.12])
 return A(grip)+amount*adjust,float(pitch)
def pole_for(q,j):
 side=1 if j==5 else -1
 return q.p[j]+A([side*.34,-.56,-.68])
def post(q,j,goal,F,kind,pole):
 return q.grasp(j,goal,F,kind,pole if pole is not None else pole_for(q,j))
def hold(q,j,goal,base,kind,pole):
 # Search the cylindrical contact manifold, keeping shaft and digit spacing
 # invariant. Limit radial deviation more strongly than palmar flexion.
 sign=1 if j==5 else -1
 if pole is None:pole=pole_for(q,j)
 shaft=kind not in ('trigger','under','over')
 kinds=['reverse','lift','wrap','fore','haft'] if shaft else [kind+'-',kind,kind+'+']
 limit=87 if shaft and not q.toss else 175 if shaft else 95 if kind=='over' else 65 if kind=='under' else 44
 theta=np.deg2rad(np.arange(-limit,limit+1,5))
 if kind=='trigger':
  theta=np.deg2rad(np.arange(-32,50,4))
 if q.toss:
  lo,hi={1:(-70,70),2:(-179,-60),3:(134,179),4:(80,135)}[q.toss]
  theta=np.deg2rad(np.arange(lo,hi+1,5))
 frames=base@Rot.from_euler('z',theta[:,None]).as_matrix()
 offsets=[];bias=[]
 for k in kinds:
  _,c,a=hands.spec(q.name,sign,k)
  offsets.append(c);bias.append(a)
 wrist=goal-np.einsum('ijk,lk->lij',frames,offsets)
 root=q.p[j];a,b=q.L[j:j+2]
 def normal(x):return x/np.maximum(.00001,np.linalg.norm(x,axis=-1,keepdims=True))
 delta=wrist-root;u=normal(delta)
 r=np.linalg.norm(delta,axis=-1);d=np.clip(r,((a-b)**2+.355*a*b)**.5,a+b-.0004)
 l=(a*a-b*b+d*d)/(2*d)
 side=pole-root
 h=normal(side-u*(u@side)[...,None])
 fore=normal((d-l)[...,None]*u-np.sqrt(np.maximum(0,a*a-l*l))[...,None]*h)
 local=np.einsum('kij,ijl->kil',fore,frames)
 x,y,z=local.transpose(2,0,1);sa,ca=np.sin(bias)[:,None],np.cos(bias)[:,None]
 direction=y*ca+z*sa
 # Penalize a shaft returning into the forearm as well as a strained wrist.
 clearance=sign*x
 cost=2.6*(1-direction)+.65*(z*ca-y*sa)**2+140*(r-d)**2+.091*theta**2
 cost+=.024*(A(bias)[:,None]-hands.spec(q.name,sign,kind)[2])**2
 if shaft or kind in ('under','over'):
  cost+=5*np.maximum(0,clearance-.06)**2*np.abs(z)**3
 if getattr(q,"stock",None) and j==5:
  # Choose on the elbow circle. Upper arm and forearm are capsules. The
  # handle pose remains fixed, but the elbow can move outside the butt.
  F,w=q.stock
  angles=np.deg2rad(np.arange(-128,129,8))
  c=np.cos(angles)[:,None,None,None];s=np.sin(angles)[:,None,None,None]
  elbows=root+l[...,None]*u+np.sqrt(np.maximum(0,a*a-l*l))[...,None]*(c*h+s*np.cross(u,h))
  handDir=ca[...,None]*frames[:,:,1]+sa[...,None]*frames[:,:,2]
  armDir=normal(wrist-elbows)
  cost=cost-2.6*(1-direction)-.65*(z*ca-y*sa)**2
  cost=cost+5.9*(1-(armDir*handDir).sum(-1))+.17*angles[:,None,None]**2
  if q.power:
   # Keep the gauntlet under the elbow plate instead of alternating
   # between the two sides of the butt at the end of recoil.
   cost+=2.8*np.maximum(0,elbows[...,2]-root[2]+.24)+.46*(.46-A(bias)[None,:,None])**2
  cost+=70*np.maximum(0,.60-(armDir*handDir).sum(-1))**2
  cost+=7*np.maximum(0,root[0]-elbows[...,0])**2+3*np.maximum(0,elbows[...,2]-root[2])**2
  for Y,Z,radius in [(-.25,-.029,.058),(-.158,-.014,.074),(-.086,-.016,.052)]:
   point=goal+F@A([0,Y,bore[w]+Z])
   for start,stop,l0,l1 in [(root,elbows,.088,.064),(elbows,wrist,.066,.045)]:
    ray=stop-start
    frac=np.clip(np.sum((point-start)*ray,axis=-1)/np.maximum(.001,(ray*ray).sum(-1)),0,1)
    gap=point-start-ray*frac[...,None]
    clearance=radius+(l0+(l1-l0)*frac)*(1.48 if q.power else 1.05)
    cost+=540*np.maximum(0,clearance-np.linalg.norm(gap,axis=-1))**2
  k,m,n=np.unravel_index(np.argmin(cost),cost.shape)
  pole=elbows[k,m,n]
 else:m,n=np.unravel_index(np.argmin(cost),cost.shape)
 return post(q,j,goal,frames[n],kinds[m],pole)

def attach(q,w,goal,pitch,yaw,off=False,fore=.39,side=None):
 F=axis(pitch,yaw);v=F[:,1];up=F[:,2]
 if w=='spear':
  # At thrust the shaft passes the outside of the wrist. Roll the heel of
  # the hand down over the shaft, with the thumb extending toward the point.
  handF=F@rot(-90)
  grip=hold(q,5,goal,handF,q.shaft,side)
  pivot=grip-q.choke*v
 else:
  # Oblique handle frame. The trigger axis follows the rake of the grip.
  gripF=F@rot(-17)
  q.stock=None if w in pistols+['smg10'] else (F,w)
  if off:
   # Right forearm follows the line of the weapon, while the left hand
   # cups the fore-end from below with the thumb forward.
   supportF=F@A([[0,1,0],[0,0,1],[1,0,0]])
   mount=v*fore+up*(bore[w]-(.012 if q.power else .031))
   constraints=[(5,A([0,0,0]),gripF,'trigger'),(9,mount,supportF,'under')]
   # Solve both reach spheres in the same prop coordinates. The adjustable
   # variables are shoulder protraction and stock position, never bone length.
   for j,rel,d,k in constraints:
    sign=1 if j==5 else -1
    g=goal+rel-d@hands.spec(q.name,sign,k)[1]
    distance=np.linalg.norm(g-q.p[j])
    amount=np.clip((distance-.42)*105,0,41 if q.power else 32)
    if j==5:amount+=min(1,max(0,1-yaw/61))*(37 if q.power else 16)
    q.d[j-1]=rot(z=sign*amount)@q.d[j-1];q.chain(j-1,j)
   for _ in range(10):
    for j,rel,d,k in constraints:
     delta=goal+rel-d@hands.spec(q.name,1 if j==5 else -1,k)[1]-q.p[j]
     goal=goal-unit(delta)*max(0,np.linalg.norm(delta)-q.L[j]-q.L[j+1]+(.02 if q.power else .006))
   grip=hold(q,5,goal,gripF,'trigger',q.p[5]+A([.93,-.39,-1.12]))
   left=hold(q,9,grip+mount,supportF,'under',q.p[9]+[-.27,.10,-.89])
   q.notes.update(support=left,mount=grip+mount)
  else:
   grip=hold(q,5,goal,gripF,'trigger',side)
  pivot=grip
 q.prop=(w,pivot,F);q.notes['grip']=grip
 q.notes['butt']=pivot-back[w]*v+up*bore[w]
 q.notes['tip' if w=='spear' else 'muzzle']=pivot+length[w]*v+up*bore[w]
def walk(q,w,i):
 q.gait(i)
 spear=w=='spear';sidearm=w in pistols or w=='smg10'
 k='Spear_Walk' if spear else 'SMG_Walk' if sidearm else 'Rifle_Walk'
 pitch=([-2,-1,0,1,2,1,0,-2] if spear else [-38,-58,-66,-66,-58,-42,-28,-36] if sidearm else [-11,-28,-42,-38,-34,-17,0,-6])[i]
 g=q.p[7]+A([.067,.046,-.068])
 g[0]=max((.51 if q.power else .408),g[0])
 g,pitch=fit(q,k,i,g,pitch,0,.46)
 if w=='pistol' and q.name=='Vault':
  g[0]=.354
  pitch=[-50,-77,-96,-91,-78,-63,-54,-53][i]
 if w not in pistols:
  # Profile swing. The far arm swings opposite the grip.
  track=[.032,-.114,-.308,-.218,-.148,.014,.179,.096]
  g[1]=(track[i]+(.005 if spear else 0))*q.scale
  g[2]=([.837,.784,.748,.832,.841,.789,.784,.836][i]+(.041 if w=='smg10' else -.041 if spear else 0))*q.scale
  g[0]=(.492 if q.power else .359)*q.scale
  if w=='smg10':
   pitch=[-39,-58,-78,-75,-64,-45,-31,-42][i]
  if w=='huntingRifle':
   pitch=[-9,-30,-45,-39,-32,-16,1,-6][i]
 if spear:
  q.shaft='wrap'
  attach(q,w,g,pitch,0)
 elif sidearm:
  if q.power and i in (0,1,2):g[1]+=[.031,.111,.041][i]
  attach(q,w,g,pitch,0)
 else:
  # Carry on the fore-end at the balance point. A low hanging wrist cannot
  # make a right angle to the pistol grip.
  F=axis(pitch,0);axisF=F@rot(-90)
  grip=hold(q,5,g,axisF,'over',q.p[5]+[.29,-.47,-.76])
  balance=.13
  pivot=grip-balance*F[:,1]-(bore[w]-.012)*F[:,2]
  q.prop=(w,pivot,F);q.notes.update(grip=grip,muzzle=pivot+length[w]*F[:,1]+bore[w]*F[:,2],butt=pivot-back[w]*F[:,1]+bore[w]*F[:,2])

def rifle(q,w,stage,i,high=False):
 # Fixed weapon length and hand spacing. Brace on the rear foot before the
 # lead foot rolls flat. The belly and shoulder turn clear of the stock.
 s=q.scale
 if stage=='Idle':
  if i not in (0,14):
   from inspect_rifle import idle
   return idle(q,w,i)
  # Key 0 is also the incoming stop, equip and Raise rest transform.
  f=0
  yaw,pitch,gy,gz=71,-3,.205,1.037
  q.body(0,0,.031,4,-28,-1,0,-9)
  q.foot(12,.257,-.098);q.foot(16,-.247,.095)
 elif stage=='Raise':
  f=i/4
  yaw=[71,41,27,14,6][i];pitch=[-3,-4,-3,-3,-5][i]
  gy=[.205,.112,.079,.063,.072][i];gz=[1.037,.914,.942,.953,.991][i]
  q.body(.013*f,.024*f,.031+.055*f,4+5*f,-28-21*f,-1,-6*f,-9-14*f)
  q.foot(12,.257-.035*f,-.098-.162*f,.035*sin(np.pi*f),-12*sin(np.pi*f),-14*f)
  q.foot(16,-.247+.077*f,.095+.343*f,.072*sin(np.pi*f),-9*sin(np.pi*f),7*f)
 else:
  r=[0,1,0,.98,0,1,.52,.19][i];f=1
  yaw=8+1*r;pitch=[-2,2,-2,2,-2,2,-7,-5][i]
  gy=.063+.004*r+(.089 if i==6 else .04 if i==7 else 0)
  gz=1.018+.013*r-(.086 if i>=6 else 0)
  q.body(.014,.034-.038*r,.08-.027*r,8-3*r,-49-3*r,2*r,-4,-23)
  q.foot(12,.222,-.260,0,0,-14);q.foot(16,-.17,.438,0,0,7)
 x=.252+.051*f
 if q.power:
  if stage=='Raise':
   yaw=[71,52,32,17,7][i];pitch=[-3,9,8,2,-2][i]
   gz=[1.037,1.013,.97,.957,.996][i]
  if stage=='Fire':
   yaw=9+5*r;pitch=[1,7,1,7,1,7,-5,-4][i]
   gz=1.069+.032*r-(.086 if i>=6 else 0)
  x+=.057;gy=max(gy+.054,.389+.003*f);yaw=min(yaw,53);pitch=pitch*.84+3
  gz+=.066*f
 if high:
  gy+=f*(.055 if q.power else .24);gz+=.227*f;pitch+=19*f
  x-=.038*f
  if q.power:
   # Raise through the central gap between the two pauldrons. Keep
   # the support hand on the rear portion of the fore-end.
   x-=.136*f;yaw-=14*f;gy+=.075*f
 if not q.power and not high and stage!='Idle':
  q.d[8]=rot(-8, -6,0)@q.d[8];q.chain(8,9)
 # A slim stock may lie beside the arm, with the left hand under the wood.
 attach(q,w,A([x,gy,gz])*s,pitch,yaw,True,(.245 if high else .375) if q.power else .403)

def counter(q,travel,bend,drop,flare,swing,automatic=False):
 # The scapula swings with the ribcage. The elbow travels behind the wrist
 # on the loaded phase, then opens as the hand sweeps back.
 q.d[8]=rot(x=drop,z=travel)@q.d[1]
 q.chain(8,9)
 relative=A([-flare,-swing,-bend])
 target=q.p[9]+relative*q.scale
 pole=q.p[9]+([-.217,-.59,-.81] if automatic and not q.power else [-.59,-.63,-.63])
 q.limb(9,target,pole,np.eye(3))
 fore=unit(q.p[11]-q.p[10])
 # Carry a little of the elbow's roll into a gravity-relaxed hand.
 down=unit(.78*fore+.22*A([0,0,-1]))
 radial=q.d[1]@A([.87,-.37,.16])
 q.mount(9,hands.frame(down,radial),'rest')
def gun(q,w,stage,i):
 s=q.scale
 if stage=='Idle':
  # Nine observed keys, then the quiet tail of the original idle loop.
  u=min(8,i)
  nod=[0,6,14,19,21,20,15,6,0][u]
  vaultPistol=w=='pistol' and q.name=='Vault'
  q.body(lean=nod*.19+2.25 if vaultPistol else nod*.23,
         look=-nod+(.5 if vaultPistol else 0),yaw=-nod*.52)
  if vaultPistol and 0<i<10:
   # Lift the elbow alongside the brow. The open hand follows a shorter
   # arc, leading with the knuckles and relaxing down on the last sample.
   goal=A([[-.34,-.05,.93],[-.247,.486,1.27],[.096,.266,1.632],[.110,.27,1.654],
           [.115,.283,1.661],[.098,.288,1.675],[.054,.295,1.656],[-.081,.471,1.405],[-.318,.319,1.071],[-.338,.144,.961]][i])
   amount=[0,6,24,27,29,27,23,10,2][u]
   q.d[8]=rot(x=-.34*amount,z=-amount)@q.d[8];q.chain(8,9)
   pole=[0,[-.8,.44,-.34],*([[-.52,.39,.57]]*5),[-.61,.42,.23],[-.56,.22,-.61]][u]
   q.limb(9,goal,q.p[9]+pole,np.eye(3))
   fore=unit(q.p[11]-q.p[10])
   fingers=unit(fore+[0,.055,-.12])
   transverse=[1,-.18,-.55] if u in (1,8) else [.04,0,-1]
   q.mount(9,hands.frame(fingers,transverse),'open')
   pitch=[-87,-85,-82,-79,-78,-79,-82,-85,-87][u]
   return attach(q,w,A([.319,-.112,.851]),pitch,0,side=q.p[5]+[.58,-.69,-.84])
  if u in (0,8):q.hand(9,q.p[9]+[-.096,.023,-.635])
  else:
   # Lead with the elbow, brush the brow, turn the wrist and lower.
   v=A([[-.32,.02,.88],[-.292,.451,1.268],[-.211,.282,1.63],[-.115,.228,1.679],
        [-.033,.23,1.677],[.048,.231,1.657],[-.118,.355,1.605],[-.243,.424,1.271]][u])*s
   if q.power:v+=A([-.06,.136,.035])
   q.d[8]=rot(x=nod*.58,z=-nod*1.53)@q.d[8];q.chain(8,9)
   q.limb(9,v,q.p[9]+[-.59,.47,-.47+.026*nod],np.eye(3))
   # Transport the radial axis across the brow. A constant pole here
   # becomes parallel to the forearm and reverses the palm on release.
   radial=blend([.95,-.23,.28],[.18,-.91,-.12],min(1,nod/12))
   q.mount(9,hands.frame(unit(q.p[11]-q.p[10]),radial),'open')
  if w=='pistol' and q.name=='Vault':
   if u in (0,8):
    q.hand(9,[-.339,-.079,.843],pole=q.p[9]+[-.51,-.55,-.72])
    q.mount(9,hands.frame(unit(q.p[11]-q.p[10]) + [.09,-.092,0],[1.,-.15,0]),'rest')
   return attach(q,w,A([.319,-.112,.851]),-87,0,side=q.p[5]+[.58,-.69,-.84])
  return attach(q,w,A([.36,-.053,.843])*s,-59,0)
 if w in pistols:
  high=stage=='High'
  # Preserve the existing high and low shot times and the single contact.
  seq=([0,.25,.68,1,1,1,.68,.25,0] if high else [0,.25,1,1,1,.49,0])
  u=seq[i];r=int(i==(4 if high else 3))
  if not u:return gun(q,w,'Idle',0)
  g=blend([.36,-.053,.843],[.174,.716,1.376] if high else [.221,.583,1.13],u)
  g+=A([.017,-.041,.062])*r
  if not q.power:
   g[1]-=(.052 if high else .065)*u
   g[2]-=(.034 if high else .047)*u
  if not high and i==5:g[0]+=.19 if q.power else .127
  pitch=-59+(60 if high else 33)*u+11*r
  if w=='pistol' and q.name=='Vault':
   pitch-=28*(1-u)**4
   g+=A([-.041,-.059,.008])*(1-u)
  if not q.power:
   if high and i in (2,6):pitch+=15
   if u==1:g[1]+=(.046 if high else .04)-.028*r
  yaw=38*u-4*r
 else:
  high='High' in stage;raising='Raise' in stage
  u=(i+1)/4 if raising else 1
  r=0 if raising else [0,1,.23,1,.21,.94,.17,.08,0][i]
  yaw=35*u-36*r
  g=blend([.36,-.053,.843],[.186,.761-.164*r,1.366+.019*r+.155*high],u)
  pitch=-59*(1-u)+u*(-2+10*r+19*high)
  if raising:g[0]+=(.337 if q.power else .319)*sin(u*np.pi)
  if not raising:g,pitch=fit(q,'SMG_Burst',i,g,pitch,2,.21)
 if w=='smg10':
  # Sink into the shot and pull the free elbow back. Keep the open hand
  # below the elbow even on the last two recovery keys.
  yaw=45*u-34*r
  q.body(0,-.018*u-.032*r,.069*u+.029*r,5*u-8*r,yaw,-2*u,4*u,15*u)
  q.foot(12,.189,.044*u,0,0,-6*u)
  q.foot(16,-.201,-.118*u,0,0,11*u)
  # Each flash has a distinct return. After the first kick the elbow
  # continues behind the hand while the wrist comes closer to the ribs.
  recover=0 if raising else [0,.047,.108,.102,.104,.091,.085,.084,.079][i]
  counter(q,9*u-8*r,.615-.143*u-.208*recover,3*u+3*r,.112+.028*u,.35*u-.116*r-.013-recover,True)
  if not raising:
   pitch=([-1,1,-2,1,-2,2,-2,-1,0][i]+19*high)
   g[2]=1.29-.049*r+.156*high
 else:
  # Shot1 reaches straight out. Shot2 starts depressed, with the
  # returning elbow moving close to the side before the hand comes down.
  yaw=42*u-6*r if high else 34*u-4*r
  q.body(0,-.049*u-.021*r,.043*u,4*u-5*r,yaw,-2*u,4*u,10*u)
  q.foot(12,.247,-.020*u);q.foot(16,-.222,-.066*u)
  if high:
   swing=[0,.061,.198,.245,.211,.23,.14,.044,0][i]
   arc=[0,.019,.092,.098,.081,.098,.087,.017,0][i]
  else:
   swing=[0,.049,.196,.173,.163,.076,0][i]
   arc=[0,.018,.083,.076,.071,.019,0][i]
  counter(q,6*u, .591-arc,8*u,.102+.032*u,swing)
 q.d[4]=rot(z=(1 if w in pistols and not q.power else 6)*u)@q.d[4];q.chain(4,5)
 if w=='smg10' and u==1:
  if not raising:
   q.d[4]=rot(z=-15*r-6*(i in (2,4)))@q.d[4];q.chain(4,5)
  d=axis(pitch-17,2)@hands.spec(q.name,1,'trigger')[1]
  g=(q.p[5]+d+unit(g*s-q.p[5]-d)*(q.L[5]+q.L[6]-.006-.021*r))/s
 attach(q,w,g*s,pitch,2,side=q.p[5]+[.311,-.36,-.78])
def ready(q):
 q.body(lean=2,yaw=-9)
 q.foot(12,.28,-.067);q.foot(16,-.258,.067)
 q.hanging(9);q.shaft='lift'
 # Low hand occupies a point visibly below shaft centre. Butt meets floor.
 q.choke=-.082
 attach(q,'spear',A([.551 if q.power else .399,-.18,.923 if q.power else .997])*q.scale,92,0,side=q.p[5]+[.38,-.52,-.73])

def spear(q,stage,i):
 q.shaft='wrap';q.choke=0
 if stage=='Ready':return ready(q)
 if stage=='Equip':
  if i==9:return ready(q)
  if i==0:
   return
  g=keys([[.33,-.10,.84],[.24,-.29,1.49],[.29,-.26,1.76],[.40,.12,1.805],[.52,.14,1.59],[.395,-.075,1.33],[.365,-.32,.984]],10)[i]*q.scale
  q.body(lean=6*sin(i*.32),yaw=-13*sin(i*.51))
  q.foot(12,.28,-.067);q.foot(16,-.258,.067)
  q.hand(9,q.p[9]+[-.16,.075,-.61])
  a=[0,-50,-76,-91,-120,-171,-202,-238,-253,-267][i]
  if i==1:g=A([.384,.351,1.517])*q.scale
  if i==2:g=A([.426,-.096,1.72])*q.scale
  if i in (3,4,5,6):
   g=A([[.415,-.232,1.768],[.413,-.106,1.914],[.424,.083,2.011],[.439,.199,1.948]][i-3])*q.scale
   q.d[4]=rot(0,-22,10)@q.d[4];q.chain(4,5)
  if i==7:g=A([.484,.171,1.216])*q.scale
  if i==8:g=A([.458,.015,1.036])*q.scale
  if i<3:q.shapes[5]='open';q.hand(5,g,155,0,-16,pole=q.p[5]+[.61,.35,-.36]);return
  g,a=fit(q,'Spear_Equip',i,g,a,0,.08)
  g[0]=max(g[0],(.507 if q.power else .398)*q.scale)
  q.shaft=['wrap','wrap','wrap','reverse','lift','wrap','fore','wrap','lift'][i]
  q.choke=-.082
  attach(q,'spear',g,a,[0,0,0,0,17,33,27,10,0][i],side=q.p[5]+[.49,.05 if i<=6 else -.58,-.48])
  return
 if stage=='Throw':
  if i==8:return
  if i==0:return ready(q)
  f=[.1,.45,.82,1,.64,.27,.14,.03,0][i]
  turn=[-19,-42,-51,-27,55,65,43,14,0][i]
  q.body(y=.19*f,drop=.13*f,lean=18*f if i>=4 else -9*f,yaw=turn,pelvis=turn*.4)
  q.foot(12,.235,-.26*f);q.foot(16,-.205,.369*f)
  q.hand(9,q.p[9]+[-.322,[0,.17,.421,.26,-.11,-.38,-.35,-.21,0][i],-.32])
  aim=keys([[.365,-.32,.984],[.46,-.54,1.52],[.36,-.38,1.84],[.26,.15,1.86],[.16,.875,1.55],[.11,.77,1.16],[.30,-.11,.82]],9)[i]*q.scale
  if i==1:aim=A([.551,-.243,1.17])*q.scale
  if i==3:aim=A([.429,.047,1.904])*q.scale
  if i==4:aim=A([.269,.747,1.62])*q.scale
  q.shaft=['lift','wrap','wrap','fore','haft','wrap','wrap','wrap','wrap'][i]
  q.shapes[5]='spread' if 5<=i<=6 else 'open'
  if i<=4:attach(q,'spear',aim,[93,67.34,24,9,3][i],1,side=q.p[5]+[.85,-.61,.24 if i!=1 else -.321])
  else:
   q.hand(5,aim,73-19*(i-5))
   if i<=6:q.mount(5,hands.frame(q.p[7]-q.p[6],[.03 if i==5 else .78,0,-1 if i==5 else -.45]),q.shapes[5])
  return
 if i==8:return ready(q)
 # A lifted lead knee opens into a planted reach. Hip and shoulder rotate in sequence.
 f=[0,.16,.46,1,.92,.55,.25,.09,0][i]
 shift=[-.032,-.061,-.066,.356,.326,.123,.025,0,0][i]
 yaw=[-29,-42,-47,34,26,-12,-38,-25,-6][i]
 q.body(0,shift,.045+f*.261-(.029 if i==4 else 0),6+f*39,yaw,-6*f,15*f,yaw*.43)
 # Extend the trailing knee while loading the front sole. Recover over
 # the planted toe instead of winding the hip around a dropped knee.
 from body import surface
 heel=rot(-27*f,0,-12*f)
 behind=[-.057,-.069,-.138,-.321 if q.power else -.351,-.321 if q.power else -.351,-.274,-.195,-.107][i]
 q.limb(12,[.196*q.scale,behind*q.scale,surface(q,12,heel)],q.p[12]+[.16,.9,.04],heel)
 q.foot(16,-.215,[.08,.19,.388,.604,.604,.474,.237,.101,0][i],[0,.126,.113,0,0,.052,.10,.04,0][i],0)
 q.limb(9,q.p[9]+A([-.224,.285-.824*f,-.385+.208*f])*q.scale,q.p[9]+[-.474,-.798,.085],np.eye(3))
 g=A([[.36,-.34,1.05],[.407,-.33,1.17],[.424,-.05,1.21],[.347,1.131,.879],[.343,.958,.824],[.36,.202,.844],[.425,-.19,1.01],[.397,-.314,1.05]][i])*q.scale
 a=[65,36,12,-3,-4,-8,14,59][i]
 g,a=fit(q,'Spear_Thrust',i,g,a,0,.55)
 if i in (1,2,3,4,5):
  g[1]=[-.39,-.039,1.015,.797,.175][i-1]*q.scale
  g[2]=[1.187,1.194,.939,.944,1.082][i-1]*q.scale
 q.choke=.065*f
 if stage=='Near':
  a-=23*f;g[1]-=.107*f;g[2]-=.181*f
 elif stage=='Low':
  a-=22*f;g[2]-=.064*f
 q.shaft=['lift','wrap','wrap','haft','fore','wrap','wrap','lift'][i]
 g[0]=max(g[0],(.388 if not q.power else .559))
 if stage in ('Near','Low'):q.choke=(.333 if stage=='Near' else .194)*f
 attach(q,'spear',g,a,0,side=q.p[5]+[.46,-.74,-.398])
def equip(q,w,i):
 if not i:return
 if i==5:
  if w in pistols or w=='smg10':return gun(q,w,'Idle',0)
  return rifle(q,w,'Idle',0)
 u=i/5
 q.body(lean=5*sin(np.pi*u),yaw=-18*sin(np.pi*u))
 q.foot(12,.29,-.04);q.foot(16,-.27,.04)
 q.hand(9,q.p[9]+A([-.12,.31*u,-.593+.12*u]),23*u)
 if w=='pistol' and q.name=='Vault':
  q.hand(9,[-.335,.011,.856],pole=q.p[9]+[-.4,-.33,-.84])
  if i==1:
   q.hand(5,[.334,-.19,.984],pole=q.p[5]+[.32,-.74,-.4])
   return
  g=A([[.373,-.137,1.042],[.368,-.094,1.064],[.351,-.046,.953]][i-2])
  return attach(q,w,g,[-63,-56,-70][i-2],0,side=q.p[5]+[.49,-.83,-.38])
 g=keys([[.33,-.10,.84],[.27,-.32,1.12],[.462,-.174,1.053],[.46,.009,1.066],[.41,.103,.985],[.27,.22,1.01]],6)[i]*q.scale
 if i<2:
  q.shapes[5]='open'
  q.hand(5,A([.425,-.204,.942])*q.scale,0,pole=q.p[5]+[.26,-.74,-.56])
 else:
  short=w in pistols or w=='smg10'
  if short:g=A([[0,0,0],[0,0,0],[.424,-.163,.954],[.436,-.016,1.018],[.376,.106,1.019]][i])*q.scale
  g[0]=max(g[0],(.469 if not short else .393)*q.scale)
  attach(q,w,g,([-54,-63,-66,-49,-43,0] if short else [0,0,-47,-34,-11,0])[i],0 if short else 18*(i-2),side=q.p[5]+([.31,-.88,-.61] if short else [.82,-.25,-1.4]))
def weapon(q,w,clip,i):
 q.rest();q.tag=w+'/'+clip+str(i);q.take=clip+str(i);q.stock=None;q.toss=i if clip=='Throw' and i<=4 else 0;q.shaft='wrap';q.choke=0
 if clip.startswith('Stop'):return stop(q,w,int(clip[4:]),i)
 if clip=='Walk':walk(q,w,i)
 elif w=='spear':spear(q,clip,i)
 elif clip=='Equip':equip(q,w,i)
 elif w in pistols or w=='smg10':gun(q,w,clip,i)
 else:rifle(q,w,clip.replace('High',''),i,'High' in clip)
def basic_clips(w):
 if w in pistols:return dict(Equip=6,Idle=11,Walk=8,High=9,Low=7)
 if w=='spear':return dict(Equip=10,Ready=1,Walk=8,Thrust=9,Near=9,Low=9,Throw=9)
 sm=w=='smg10'
 return dict(Equip=6,Idle=1 if sm else 15,Walk=8,Raise=4 if sm else 5,Fire=9 if sm else 8,RaiseHigh=4 if sm else 5,FireHigh=9 if sm else 8)

def weapon_clips(w):
 return {**basic_clips(w),**{'Stop'+str(i):4 for i in range(8)}}
def between(a,b,t):
 return Rot.from_rotvec(Rot.from_matrix(b@a.T).as_rotvec()*t).as_matrix()@a
def stop(q,w,phase,i):
 # An interruptible finish in four samples. Land the swinging sole, then
 # replace the trailing foot while the first one bears the body weight.
 from body import surface
 u=(i+1)/5
 def read(action,t):
  weapon(q,w,action,t);q.settle()
  return q.p.copy(),q.d.copy(),q.prop,q.notes['grip'].copy()
 a,ad,(_,pos,F),hand=read('Walk',phase)
 b,bd,(_,dst,G),end=read('Ready' if w=='spear' else 'Idle',0)
 q.rest();q.tag=w+'/Stop'+str(phase)+str(i);q.stock=None;q.shaft='wrap';q.choke=0;q.take='Stop'+str(phase)+'_'+str(i)
 s=q.scale
 q.p[0]=blend(a[0],b[0],u)
 q.p[0,2]-=.025*sin(np.pi*u)
 for j in (0,1,2,3,4,8):q.d[j]=between(ad[j],bd[j],u)
 for j,k in [(0,1),(1,2),(2,3),(1,4),(4,5),(1,8),(8,9),(0,12),(0,16)]:q.chain(j,k)
 loaded=12 if phase in (2,3,4,5) else 16
 for j in (12,16):
  t=max(0,(i-1)/3) if j==loaded else min(1,(i+1)/2)
  foot=between(ad[j+2],bd[j+2],t)
  goal=blend(a[j+2],b[j+2],t)
  goal[2]=surface(q,j,foot)+(.039*s*sin(np.pi*t) if t<1 else 0)
  q.limb(j,goal,blend(a[j+1],b[j+1],t)+[0,.27,0],foot)
 # Maintain the bore and stock as one rigid object. The free hand takes
 # the fore-end as the carrying hand slides back onto the trigger grip.
 T=between(F,G,u)
 grip=blend(hand,end,u)
 grip[1]+=(.046 if w=='huntingRifle' else .094)*sin(np.pi*u)
 grip[0]+=(.014 if w=="huntingRifle" else .043)*s*sin(np.pi*u)
 if w=='huntingRifle':
  if i>=2:
   # Let both clavicles advance as the second hand finds the wood.
   pitch,_,yaw=Rot.from_matrix(T).as_euler('xyz',degrees=True)
   return attach(q,w,grip,pitch,yaw,True,.375 if q.power else .403)
  if i==0:
   grip=hold(q,5,grip,T@rot(-90),'over',q.p[5]+[.29,-.47,-.76])
   pivot=grip-T@A([0,.112,bore[w]-.012])
  else:
   q.stock=(T,w)
   grip=hold(q,5,grip,T@rot(-17),'trigger',q.p[5]+[.93,-.39,-1.12])
   pivot=grip
  mount=pivot+T@A([0,.375 if q.power else .403,bore[w]-.012])
  q.hand(9,blend(a[11],mount-[0,0,.075],(i+1)/3))
  q.shapes[9]='open'
 else:
  q.limb(9,blend(a[11],b[11],u),blend(a[10],b[10],u)+[-.11,-.19,0],np.eye(3))
  if w=='spear':
   grip[2]+=.066*sin(np.pi*u)
   grip=hold(q,5,grip,T@rot(-90),'wrap',q.p[5]+[.38,-.52,-.73])
   pivot=grip+.082*u*T[:,1]
  else:
   # Bring the muzzle past the far thigh as the rear foot swings through.
   if phase in (1,2,3,4):
    lift=sin(np.pi*u)
    grip[1]+=((.278 if w=='smg10' else .222) if q.power else .081)*lift
    T=T@rot((21 if q.power else 12)*lift)
   grip=hold(q,5,grip,T@rot(-17),'trigger',None);pivot=grip
 q.prop=(w,pivot,T);q.notes['grip']=grip
 q.notes['tip' if w=='spear' else 'muzzle']=pivot+T@A([0,length[w],bore[w]])
 q.notes['butt']=pivot+T@A([0,-back[w],bore[w]])
