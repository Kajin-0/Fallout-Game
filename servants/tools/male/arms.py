"""Shared weapon curves. Reference profile positions are local to each annotated head.
Reconstruct out-of-plane turns with the front and rear views, constrain in 3D."""
from rig import *
pistols=['pistol','pistol223','plasmaPistol']
weapons=pistols+['huntingRifle','combatShotgun','laserRifle','smg10','spear']
length={'huntingRifle':.864,'combatShotgun':.789,'laserRifle':.897,'smg10':.37,'spear':1.014}
back={'huntingRifle':.265,'combatShotgun':.287,'laserRifle':.274,'smg10':.113,'spear':1.076}
bore={'huntingRifle':.074,'combatShotgun':.082,'laserRifle':.095,'smg10':.141,'spear':0}
length.update(pistol=.311,pistol223=.352,plasmaPistol=.377)
back.update(pistol=.06,pistol223=.07,plasmaPistol=.058)
bore.update(pistol=.116,pistol223=.121,plasmaPistol=.13)
for w in bore:
 if w!='spear':bore[w]+=.032 if w in pistols+['smg10'] else .068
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
   mount=v*fore+up*(bore[w]-(.009 if w=='combatShotgun' else 0.))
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
     goal=goal-unit(delta)*max(0,np.linalg.norm(delta)-q.L[j]-q.L[j+1]+.006)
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
 pitch=([-2,-1,0,1,2,1,0,-2] if spear else [-35,-44,-55,-61,-55,-42,-32,-30] if sidearm else [-9,-23,-36,-39,-30,-18,-4,-7])[i]
 g=q.p[7]+A([.067,.046,-.068])
 g[0]=max((.51 if q.power else .408),g[0])
 g,pitch=fit(q,k,i,g,pitch,0,.46)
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
  balance=.316 if w!='huntingRifle' else .282
  pivot=grip-balance*F[:,1]-(bore[w]-(.009 if w=='combatShotgun' else 0.))*F[:,2]
  q.prop=(w,pivot,F);q.notes.update(grip=grip,muzzle=pivot+length[w]*F[:,1]+bore[w]*F[:,2],butt=pivot-back[w]*F[:,1]+bore[w]*F[:,2])

def rifle(q,w,stage,i,high=False):
 s=q.scale;f=0;turn=44 if q.power or high else 33
 if stage=='Idle':
  k='Rifle_Idle'
  yaw=[62,51,39,32,39,53,56,43,42,52,40,25,33,48,62][i]
  pitch=[6,24,37,29,24,24,21,19,16,18,28,37,34,22,6][i]
  head=[0,-5,-8,-11,-18,-20,-23,-23,-18,-14,-11,-7,-5,-2,0][i]
  g=A([.235,.217,.985])+A([0,.05,.115])*sin(i*np.pi/14)
  q.body(0,0,.014,3,2,0,head)
  q.foot(12,.282,-.076);q.foot(16,-.265,.065)
 elif stage=='Raise':
  k='Rifle_Shot1';f=i/4
  yaw=[62,45,26,14,7][i];pitch=[6,13,11,6,1][i]
  g=blend([.235,.217,.985],[.205,.131,1.01],f)
  q.body(0,.035*f,.014+.077*f,3+6*f,2-turn*f,0,4*f,-12*f)
  q.foot(12,.282-.09*f,-.076-.13*f,.052*sin(np.pi*f));q.foot(16,-.265+.085*f,.065+.315*f,.13*sin(np.pi*f))
 else:
  k='Rifle_Burst';r=[0,1,0,.93,0,1,.5,0][i];f=1
  yaw=6+r*2;pitch=2+5*r-(4 if i>=6 else 0)
  g=A([.196,.119-.054*r,1.03+.018*r-(.109 if i>=6 else 0)])
  q.body(.012*r,.035-.051*r,.091-.017*r,8-8*r,2-turn-5*r,2*r,4,-12)
  q.foot(12,.192,-.206);q.foot(16,-.18,.38)
 # Keep the rear stock beside the ribs, and the trigger clear of the bindings.
 g,pitch=fit(q,k,i,g*s,pitch,yaw,.30 if stage=='Fire' else .41)
 g[0]=max(g[0],(.228 if not q.power else .278)-.048*min(1,yaw/35))
 # The shell needs more standoff. Keep the lighter actions tucked in.
 safe=(.498-.079*min(1,yaw/42)) if q.power else (.241-.026*min(1,yaw/42))
 # The raised stock travels back toward the arm. Extend the hold
 # progressively as the barrel comes up, preserving the initial idle grip.
 if high and not q.power:safe+=f*(.171-.053*min(1,yaw/42))
 g[1]=max(g[1],safe)
 if stage=='Fire':g[1]+=.036*(1-r)
 g[2]+=(.137 if q.power or high else .009)*f
 if high:g[2]+=.11*f;pitch+=19*f
 elif stage!='Idle':pitch-=5*f
 attach(q,w,g,pitch,yaw,True,.283 if w=='combatShotgun' else .271)
def gun(q,w,stage,i):
 s=q.scale
 if stage=='Idle':
  a=np.sin(i*np.pi/10) if w in pistols else 0
  q.body(lean=2*a,look=-9*a)
  q.hand(9,q.p[9]+[-.096,.023,-.635])
  return attach(q,w,A([.36,-.053+.142*a,.843+.054*a])*s,-59+15*a,0)
 if w in pistols:
  high=stage=='High'
  # Preserve the existing high and low shot times and the single contact.
  seq=([0,.25,.68,1,1,1,.68,.25,0] if high else [0,.25,1,1,1,.49,0])
  u=seq[i];r=int(i==(4 if high else 3))
  if not u:return gun(q,w,'Idle',0)
  g=blend([.36,-.053,.843],[.174,.716,1.376] if high else [.221,.583,1.13],u)
  g+=A([.017,-.041,.062])*r
  if not high and i==5:g[0]+=.19 if q.power else .127
  pitch=-59+(60 if high else 33)*u+11*r
  yaw=38*u-4*r
 else:
  high='High' in stage;raising='Raise' in stage
  u=(i+1)/4 if raising else 1
  r=0 if raising else [0,1,.23,1,.21,.94,.17,.08,0][i]
  yaw=35*u-36*r
  g=blend([.36,-.053,.843],[.186,.761-.117*r,1.366+.019*r+.155*high],u)
  pitch=-59*(1-u)+u*(-2+10*r+19*high)
  if raising:g[0]+=(.258 if q.power else .221)*sin(u*np.pi)
  if not raising:g,pitch=fit(q,'SMG_Burst',i,g,pitch,2,.21)
 q.body(0,-.037*r,.026*u,4*u-4*r,yaw,-2*u,5*u,10*u)
 q.foot(12,.273,-.024*u);q.foot(16,-.269,-.077*u)
 q.hand(9,q.p[9]+blend([-.094,.023,-.635],[-.147,-.391+.021*r,-.459],u)*s,
        -41*u,pole=q.p[9]+[-.29,-.16,-.88])
 q.d[4]=rot(z=6*u)@q.d[4];q.chain(4,5)
 if w=='smg10' and u==1:
  d=axis(pitch-17,2)@hands.spec(q.name,1,'trigger')[1]
  g=(q.p[5]+d+unit(g*s-q.p[5]-d)*(q.L[5]+q.L[6]-.005-.014*r))/s
 attach(q,w,g*s,pitch,2,side=q.p[5]+[.311,-.36,-.78])
def ready(q):
 q.body(lean=2,yaw=-9)
 q.foot(12,.28,-.067);q.foot(16,-.258,.067)
 q.hanging(9);q.shaft='lift'
 # Low hand occupies a point visibly below shaft centre. Butt meets floor.
 q.choke=-.082
 attach(q,'spear',A([.551 if q.power else .399,-.18,.997])*q.scale,92,0,side=q.p[5]+[.38,-.52,-.73])

def spear(q,stage,i):
 q.shaft='wrap';q.choke=0
 if stage=='Ready':return ready(q)
 if stage=='Equip':
  if i==9:return ready(q)
  if i==0:
   return
  g=keys([[.33,-.10,.84],[.24,-.29,1.49],[.29,-.26,1.76],[.40,.12,1.805],[.52,.14,1.59],[.395,-.075,1.33],[.365,-.32,.984]],10)[i]*q.scale
  q.body(lean=6*sin(i*.32),yaw=-13*sin(i*.51))
  q.foot(12,.29,-.045);q.foot(16,-.27,.05)
  q.hand(9,q.p[9]+[-.16,.075,-.61])
  a=[0,-50,-76,-91,-120,-163,-207,-238,-253,-267][i]
  if i==1:g=A([.384,.351,1.517])*q.scale
  if i==2:g=A([.418,-.086,1.698])*q.scale
  if i==7:g=A([.484,.171,1.216])*q.scale
  if i==8:g=A([.458,.015,1.036])*q.scale
  if i<3:q.shapes[5]='open';q.hand(5,g,155,0,-16,pole=q.p[5]+[.61,.51,-.36]);return
  g,a=fit(q,'Spear_Equip',i,g,a,0,.29)
  g[0]=max(g[0],.398*q.scale)
  q.shaft=['wrap','wrap','wrap','reverse','lift','wrap','fore','wrap','lift'][i]
  q.choke=-.082
  attach(q,'spear',g,a,0,side=q.p[5]+[.49,.05 if i<=6 else -.58,-.48])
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
 shift=[0,0,.075,.387,.345,.179,.04,0,0][i]
 yaw=[-29,-42,-47,34,26,-12,-38,-25,-6][i]
 q.body(0,shift,.045+f*.286,6+f*42,yaw,-6*f,15*f,yaw*.43)
 # Extend the trailing knee while loading the front sole. Recover over
 # the planted toe instead of winding the hip around a dropped knee.
 q.foot(12,.227,[-.057,-.069,-.147,-.393,-.377,-.291,-.195,-.107][i],.067*f,-24*f,-12*f,out=.16)
 q.foot(16,-.215,[.08,.19,.45,.604,.604,.499,.237,.101,0][i],[0,.157,.147,0,0,.075,.10,.04,0][i],0)
 q.hand(9,q.p[9]+A([-.305,.315-.69*f,-.391+.185*f]),69-137*f)
 g=A([[.36,-.34,1.05],[.407,-.33,1.17],[.424,-.05,1.21],[.347,1.131,.879],[.343,.958,.824],[.36,.202,.844],[.425,-.19,1.01],[.397,-.314,1.05]][i])*q.scale
 a=[65,36,12,-3,-4,-8,14,59][i]
 g,a=fit(q,'Spear_Thrust',i,g,a,0,.47)
 if stage=='Near':
  a-=23*f;g[1]-=.107*f;g[2]-=.181*f
 elif stage=='Low':
  a-=22*f;g[2]-=.064*f
 q.shaft=['lift','wrap','wrap','haft','fore','wrap','wrap','lift'][i]
 g[0]=max(g[0],(.388 if not q.power else .486))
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
 q.rest();q.take=clip+str(i);q.stock=None;q.toss=i if clip=='Throw' and i<=4 else 0;q.shaft='wrap';q.choke=0
 if clip=='Walk':walk(q,w,i)
 elif w=='spear':spear(q,clip,i)
 elif clip=='Equip':equip(q,w,i)
 elif w in pistols or w=='smg10':gun(q,w,clip,i)
 else:rifle(q,w,clip.replace('High',''),i,'High' in clip)
def weapon_clips(w):
 if w in pistols:return dict(Equip=6,Idle=11,Walk=8,High=9,Low=7)
 if w=='spear':return dict(Equip=10,Ready=1,Walk=8,Thrust=9,Near=9,Low=9,Throw=9)
 sm=w=='smg10'
 return dict(Equip=6,Idle=1 if sm else 15,Walk=8,Raise=4 if sm else 5,Fire=9 if sm else 8,RaiseHigh=4 if sm else 5,FireHigh=9 if sm else 8)
