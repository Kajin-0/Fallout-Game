"""Shared weapon curves. Reference profile positions are local to each annotated head.
Reconstruct out-of-plane turns with the front and rear views, constrain in 3D."""
from rig import *
weapons=['huntingRifle','combatShotgun','laserRifle','smg10','spear']
length={'huntingRifle':.864,'combatShotgun':.789,'laserRifle':.897,'smg10':.407,'spear':1.014}
back={'huntingRifle':.33,'combatShotgun':.35,'laserRifle':.34,'smg10':.188,'spear':1.076}
bore={'huntingRifle':.074,'combatShotgun':.082,'laserRifle':.095,'smg10':.094,'spear':0}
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
def attach(q,w,goal,pitch,yaw,off=False,fore=.39,handAngle=None,side=None):
 # Move the clavicle and solve both chains in the plane of the barrel.
 F=axis(pitch,yaw);v=F[:,1];up=F[:,2]
 p=handAngle if handAngle!=None else (67+pitch if off else 83+pitch if w=='smg10' and goal[2]>1.02 else 2)
 tw=np.clip(yaw,-35,35) if off else 0
 if off:
  target=v*fore+up*(bore[w]-.045)
  for arm,sign in [(4,1),(8,-1)]:
   vec=goal+(target if sign<0 else 0)-q.p[arm+1]
   turn=rot(z=sign*max(0,min(42 if q.power else 29,vec[1]*59)))
   q.d[arm]=turn@q.d[arm];q.chain(arm,arm+1)
  for _ in range(16):
   for j,rel,angle in [(5,A([0,0,0]),p),(9,target,98+pitch)]:
    u=goal+rel-q.p[j]-rot(angle,0,tw)@q.palm[j]
    goal=goal-unit(u)*max(0,np.linalg.norm(u)-q.L[j]-q.L[j+1]+.003)
 grip=q.hand(5,goal,p,0,tw,pole=side)
 if off:
  point=grip+target
  left=q.hand(9,point,98+pitch,0,tw,pole=q.p[9]+A([-.29,.11,-.85]))
  q.notes.update(support=left,mount=point)
  # A supported stock cannot float. Rotate the gun between both grip points.
  F=align(target,left-grip)@F
  v=F[:,1];up=F[:,2]
  q.notes['mount']=grip+fore*v+up*(bore[w]-.045)
 q.prop=(w,grip,F);q.notes['grip']=grip
 q.notes['butt']=grip-back[w]*v+up*bore[w]
 q.notes['tip' if w=='spear' else 'muzzle']=grip+length[w]*v+up*bore[w]
def walk(q,w,i):
 q.gait(i)
 spear=w=='spear';smg=w=='smg10'
 k='Spear_Walk' if spear else 'SMG_Walk' if smg else 'Rifle_Walk'
 pitch=([-1,-1,0,1,2,1,0,-2] if spear else [-27,-47,-58,-61,-53,-39,-21,-24] if smg else [-9,-23,-36,-39,-30,-18,-4,-7])[i]
 g=q.p[7]+A([.075 if spear else .058,.035,-.07])
 g[0]=max(.355*q.scale,g[0])
 g,pitch=fit(q,k,i,g,pitch,0,.64)
 attach(q,w,g,pitch,0,handAngle=2+pitch*.24)
def rifle(q,w,stage,i,high=False):
 s=q.scale;f=0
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
  q.body(0,.035*f,.014+.077*f,3+6*f,2-31*f,0,4*f,-12*f)
  q.foot(12,.282-.09*f,-.076-.13*f,.052*sin(np.pi*f));q.foot(16,-.265+.085*f,.065+.315*f,.13*sin(np.pi*f))
 else:
  k='Rifle_Burst';r=[0,1,0,.93,0,1,.5,0][i];f=1
  yaw=6+r*2;pitch=2+5*r-(4 if i>=6 else 0)
  g=A([.196,.119-.054*r,1.03+.018*r-(.109 if i>=6 else 0)])
  q.body(.012*r,.035-.051*r,.091-.017*r,8-8*r,-29-6*r,2*r,4,-12)
  q.foot(12,.192,-.206);q.foot(16,-.18,.38)
 g,pitch=fit(q,k,i,g*s,pitch,yaw,.35 if stage=='Fire' else .57)
 if high:g[2]+=.13*f;pitch+=19*f
 elif stage!='Idle':pitch-=5*f
 attach(q,w,g,pitch,yaw,True,.371 if w=='combatShotgun' else .394)
def smg(q,i,high=False,raiseOnly=False):
 # The open left arm balances the firing shoulder.
 r=([0,1,.21,1,.2,.94,.17,.08,0] if not raiseOnly else [0]*4)[i]
 u=(i+1)/4 if raiseOnly else 1
 q.body(0,-.039*r,.025*u,4*u-4*r,35*u-46*r,-4*u,5*u,15*u)
 q.foot(12,.266,.012-.034*u);q.foot(16,-.265,-.02-.081*u)
 # Lower trailing elbow, wrist continuing the forearm line.
 q.hand(9,q.p[9]+blend([-.07,-.04,-.61],[-.158,-.379+.032*r,-.476],u)*q.scale,
        -63*u,0,-5*u,pole=q.p[9]+[-.26,-.12,-.83])
 # Lead shoulder turns into the shot. Recoil happens mostly at the torso and wrist.
 q.d[4]=rot(z=5*u)@q.d[4];q.chain(4,5)
 g=blend([.33,-.10,.835],[.166,.762-r*.087,1.366+.019*r],u)*q.scale
 pitch=-47*(1-u)+u*(-1+9*r)
 if not raiseOnly:g,pitch=fit(q,'SMG_Burst',i,g,pitch,2,.33)
 if high:g[2]+=.165*u;pitch+=21*u
 angle=84*u+pitch*.55
 if u==1:
  offset=rot(angle)@q.palm[5]
  arm=g-q.p[5]-offset
  g=q.p[5]+offset+unit(arm)*(q.L[5]+q.L[6]-.0025-.015*r)
 attach(q,'smg10',g,pitch,2,handAngle=angle)
def ready(q):
 q.body(lean=2,yaw=-6)
 q.foot(12,.28,-.067);q.foot(16,-.258,.067)
 q.hanging(9)
 attach(q,'spear',A([.365,-.32,.984])*q.scale,93,0,handAngle=-22)
def spear(q,stage,i):
 if stage=='Ready':return ready(q)
 if stage=='Equip':
  if i==9:return ready(q)
  if i==0:
   q.hand(5,A([.297,.367,1.241])*q.scale,84);return
  g=keys([[.33,-.10,.84],[.24,-.29,1.49],[.29,-.26,1.76],[.40,.12,1.805],[.52,.14,1.59],[.395,-.075,1.33],[.365,-.32,.984]],10)[i]*q.scale
  q.body(lean=6*sin(i*.32),yaw=-13*sin(i*.51))
  q.foot(12,.29,-.045);q.foot(16,-.27,.05)
  q.hand(9,q.p[9]+[-.16,.075,-.61])
  a=[0,-50,-76,-91,-120,-163,-207,-238,-253,-267][i]
  if i==1:g=A([.274,.156,1.72])*q.scale
  if i<3:q.hand(5,g,155,0,-16,pole=q.p[5]+[.72,.65,.24]);return
  g,a=fit(q,'Spear_Equip',i,g,a,0,.38)
  attach(q,'spear',g,a,0,handAngle=[0,0,0,151,145,131,112,73,15,0][i],side=q.p[5]+[.67,.05,-.3])
  return
 if stage=='Throw':
  if i==8:return
  f=[.1,.45,.82,1,.64,.27,.14,.03,0][i]
  turn=[-19,-42,-51,-27,55,65,43,14,0][i]
  q.body(y=.19*f,drop=.13*f,lean=18*f if i>=4 else -9*f,yaw=turn,pelvis=turn*.4)
  q.foot(12,.235,-.26*f);q.foot(16,-.205,.369*f)
  q.hand(9,q.p[9]+[-.26,.48 if i<4 else -.38,-.26])
  aim=keys([[.365,-.32,.984],[.46,-.54,1.52],[.36,-.38,1.84],[.26,.15,1.86],[.16,.875,1.55],[.11,.77,1.16],[.30,-.11,.82]],9)[i]*q.scale
  if i<=4:attach(q,'spear',aim,[93,58,24,9,3][i],1,handAngle=[-22,148,163,140,104][i],side=q.p[5]+[.75,-.6,.16])
  else:q.hand(5,aim,73-19*(i-5))
  return
 if i==8:return ready(q)
 # A lifted lead knee opens into a planted reach. Hip and shoulder rotate in sequence.
 f=[0,.16,.46,1,.92,.55,.25,.09,0][i]
 shift=[0,0,.075,.387,.345,.179,.04,0,0][i]
 yaw=[-29,-42,-47,34,26,-12,-38,-25,-6][i]
 q.body(0,shift,.06+f*.33,6+f*40,yaw,-6*f,15*f,yaw*.43)
 q.foot(12,.24,-.035-.218*f,.063*f,-13*f)
 q.foot(16,-.215,[.08,.19,.45,.604,.604,.499,.237,.101,0][i],[0,.157,.147,0,0,.075,.10,.04,0][i],0)
 q.hand(9,q.p[9]+A([-.205,.418-.945*f,-.36+.284*f]),69-137*f)
 g=A([[.36,-.34,1.05],[.407,-.33,1.17],[.424,-.05,1.21],[.296,1.099,.836],[.302,.89,.761],[.36,.202,.844],[.425,-.19,1.01],[.397,-.314,1.05]][i])*q.scale
 a=[56,36,12,-3,-4,-8,14,51][i]
 g,a=fit(q,'Spear_Thrust',i,g,a,0,.47)
 if stage=='Near':
  a-=23*f;g[1]-=.107*f;g[2]-=.181*f
 elif stage=='Low':
  a-=22*f;g[2]-=.064*f
 attach(q,'spear',g,a,0,handAngle=[-25,-12,14,78,61,12,-16,-21][i])
 if stage in ('Near','Low'):
  shift=(.69 if stage=='Near' else .215)*f
  w,p,F=q.prop;q.prop=(w,p-shift*F[:,1],F)
  for k in ['butt','tip']:q.notes[k]-=shift*F[:,1]
def equip(q,w,i):
 if not i:return
 if i==5:
  if w=='smg10':return attach(q,w,A([.356,-.103,.823])*q.scale,-47,0)
  return rifle(q,w,'Idle',0)
 u=i/5
 q.body(lean=5*sin(np.pi*u),yaw=-18*sin(np.pi*u))
 q.foot(12,.29,-.04);q.foot(16,-.27,.04)
 q.hand(9,q.p[9]+A([-.12,.31*u,-.593+.12*u]),23*u)
 g=keys([[.33,-.10,.84],[.27,-.32,1.12],[.33,-.42,1.45],[.424,-.08,1.25],[.41,.103,.985],[.27,.22,1.01]],6)[i]*q.scale
 if i<2:q.hand(5,g,-32)
 else:attach(q,w,g,[-35,-55,-83,-58,-26,6][i],0 if w=='smg10' else 11*(i-2),handAngle=35*(i-3))
def weapon(q,w,clip,i):
 q.rest()
 if clip=='Walk':walk(q,w,i)
 elif w=='spear':spear(q,clip,i)
 elif clip=='Equip':equip(q,w,i)
 elif w=='smg10':
  if clip=='Idle':attach(q,w,A([.356,-.103,.823])*q.scale,-47,0)
  else:smg(q,i,'High' in clip,'Raise' in clip)
 else:rifle(q,w,clip.replace('High',''),i,'High' in clip)
def weapon_clips(w):
 if w=='spear':return dict(Equip=10,Ready=1,Walk=8,Thrust=9,Near=9,Low=9,Throw=9)
 sm=w=='smg10'
 return dict(Equip=6,Idle=1 if sm else 15,Walk=8,Raise=4 if sm else 5,Fire=9 if sm else 8,RaiseHigh=4 if sm else 5,FireHigh=9 if sm else 8)
