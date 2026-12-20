"""Unarmed, shared twenty-bone contacts. Terminal clips are independent takes."""
from rig import *
clips=dict(Climb=8,Forward=6,Back=10,Prone=1,Supine=1,Pool=1,RiseChest=11,RiseBack=17,Chest=19,Chunk=22)
def climb(q,i):
 # Offsets in actor space. One hand releases only after the opposite hand closes.
 s=q.scale;r=i*.10625
 q.climbing=True
 q.body(.024*sin(i*np.pi/4),-.129 if q.power else -.187,.115-.027*cos(i*np.pi/2),-8,9*sin(i*np.pi/4),0,34)
 for j,side,phase in [(5,1,0),(9,-1,4)]:
  u=(i+phase)%8
  lift=[0,0,0,0,0,.224,.437,.731][u]
  y=.289-[0,0,0,0,0,.097,.112,.038][u]
  q.d[j-1]=rot(z=side*(33 if q.power else 23))@q.d[j-1];q.chain(j-1,j)
  pos=A([side*(.251+.031*sin(max(0,u-4)*np.pi/4)),y,(1.676 if q.power else 1.775)-u*.10625+lift])*s
  # Rung runs across X. Radial edge points medially. The wrist moves behind
  # the bar as the fingers uncurl and reach above it.
  angle=[49,58,61,57,56,67,74,64][u]
  # local +Y points forward and up, palm towards +Y and down
  F=hands.frame([0,cos(radians(angle)),sin(radians(angle))],[0,-side*sin(radians(angle)),side*cos(radians(angle))])
  pole=q.p[j]+A([side*.39,-.12,-.88])
  if u<5:
   q.grasp(j,pos,F,'rail',pole)
  else:
   q.limb(j,pos-F[:,1]*.10,pole,np.eye(3))
   q.mount(j,F,'open' if u!=6 else 'spread')
   q.sockets[j]=q.p[j+2]+F[:,1]*.10
  q.notes['rungR' if j==5 else 'rungL']=q.sockets[j]+[0,0,r*s]
 for j,side,phase in [(12,1,4),(16,-1,0)]:
  u=(i+phase)%8
  z=.436-u*.10625+[0,0,0,0,0,.154,.382,.67][u]
  y=.139-[0,0,0,0,0,.104,.26,.125][u]
  q.foot(j,side*.213,y,z,-[0,0,0,0,0,16,23,13][u],-side*9,1.03)
  q.notes['stepR' if j==12 else 'stepL']=q.p[j+2]+[0,0,r*s]
def entry(q,i,exit=False):
 if exit:i=4-i
 if i==0:return
 climb(q,0)
 if i==4:return
 u=[0,.18,.54,.86,1][i]
 # Keep wrist and knee targets on the same branch as the loaded endpoint.
 target=q.p.copy();d=q.d.copy()
 q.rest();q.climbing=True
 q.p[0]=blend(q.home[0],target[0],u)
 q.d=Rot.from_rotvec(Rot.from_matrix(d).as_rotvec()*u).as_matrix()
 for j,k in [(0,1),(1,2),(2,3),(1,4),(4,5),(1,8),(8,9),(0,12),(0,16)]:q.chain(j,k)
 for j,side in [(5,1),(9,-1),(12,1),(16,-1)]:
  end=blend(q.home[j+2],target[j+2],u)
  pole=q.p[j]+([side*.34,-.32,-.74] if j<12 else [side*.67,.83,0])
  if j<12:end[1]+=.24*sin(np.pi*u);q.shapes[j]='open'
  q.limb(j,end,pole,q.d[j+2].copy())
 if i>=2:
  for arm,side in [(5,1),(9,-1)]:
   dst=q.p[arm+2]-q.p[arm+1]
   q.mount(arm,hands.frame(dst,[.44 if i==2 else .12,-side,side*.25]),'open')
 q.notes={}

def surface(q,j,turn):
 if not hasattr(q,'soles'):
  q0=q.d.copy();p=q.p.copy()
  q.d[:]=np.eye(3);q.p[:]=q.home;v=q.skin()
  q.d=q0;q.p=p
  q.soles={k:v[q.w[:,k+2:k+4].sum(1)>.65]-q.home[k+2] for k in (12,16)}
 return -float((q.soles[j]@turn[2]).min())
def brace(q,j,side,base,direction):
 # Finger pads face the ground. Extend in plane away from the elbow.
 X=A([0.,0.,side]);Y=unit(A([side*direction[0],direction[1],0.]))
 F=hands.frame(Y,X)
 v=hands.geometry(q.name,side,'brace')[0]
 base[2]=-min(v@F[2])
 q.limb(j,base,q.p[j]+[side*.51,-.72,.06],np.eye(3))
 q.mount(j,F,'brace')
 q.notes['loadR' if j==5 else 'loadL']=q.p[j+2].copy()
def floor(q,front,progress=0):
 if progress>=1:return
 i=round(progress*(10 if front else 16));s=q.scale
 # Pelvis height, fore-aft, spine inclination, yaw, roll. The second foot
 # gathers while the loaded palm stays down, then the heel takes the weight.
 if front:
  seq=[(.155,0,91,-3,2),(.16,0,86,1,1),(.174,.015,78,4,1),(.211,.016,57,6,2),(.247,.016,53,6,2),(.339,.018,48,11,3),(.441,-.03,37,17,5),(.484,-.047,34,20,5),(.638,-.023,28,11,0),(.803,.002,13,0,0)]
  feet=[(-.834,-.81),(-.834,-.81),(-.834,-.81),(-.834,-.81),(-.834,-.772),(-.815,-.401),(-.69,.147),(-.499,.249),(-.359,.27),(-.26,.204)]
  angles=[(-109,-109),(-109,-109),(-109,-109),(-109,-109),(-109,-99),(-98,-70),(-93,-17),(-94,0),(-53,0),(-24,0)]
  wrists=[(.534,.787,.041,.83,.042),(.466,.573,.046,.618,.054),None,None,None,None,(.326,.45,.137,.257,.258),(.32,.429,.274,.345,.383),(.329,.309,.431,.41,.574),(.35,.017,.675,.131,.695)]
 else:
  seq=[(.154,0,-89,0,-1),(.157,0,-87,-1,-2),(.162,0,-78,-6,-6),(.166,-.008,-66,-10,-10),(.169,-.019,-51,-16,-12),(.17,-.023,-38,-18,-12),(.17,-.023,-26,-3,-9),(.177,-.023,-13,12,-6),(.18,-.021,5,28,-2),(.208,-.012,21,39,3),(.265,.012,28,46,5),(.353,.022,30,40,4),(.446,.01,23,31,2),(.552,0,18,15,0),(.718,0,18,4,0),(.87,0,8,0,0)]
  feet=[(.831,.832),(.83,.651),(.83,.488),(.83,.432),(.83,.412),(.83,.392),(.829,.372),(.725,.362),(.543,.32),(.357,.277),(.278,.25),(.137,.247),(-.014,.247),(-.157,.231),(-.157,.203),(-.117,.127)]
  angles=[(71,66),(73,38),(73,15),(73,7),(73,3),(73,3),(73,3),(60,0),(39,0),(17,0),(0,0),(-16,0),(-24,0),(-18,0),(-11,0),(-4,0)]
  wrists=[(.603,-.247,.043,-.125,.047),(.544,-.244,.045,-.171,.069),(.582,-.287,.052,-.242,.274),(.512,-.256,.05,-.085,.392),(.476,-.238,.05,.037,.446),(.442,-.217,.05,.122,.462),(.423,-.176,.05,.188,.461),(.421,-.13,.059,.261,.467),(.408,.215,.143,.123,.395),(.389,.458,.211,-.087,.358),(.336,.601,.376,-.258,.372),(.311,.644,.502,-.331,.397),(.281,.673,.714,-.317,.444),(.311,.618,.761,-.152,.51),(.357,.252,.617,.267,.637),(.349,.05,.737,.112,.756)]
 z,y,lean,yaw,roll=seq[i]
 if not front and i<=5:yaw=[0,-1,-4,-6,-9,-9][i]
 if q.power:z+=.043*(1-progress)
 # Account for the shell and pack using the lowest evaluated surface of
 # each outfit. The second key releases the shoulder before the push.
 if i<2:
  depth={'Vault':(.036,.011),'Jacket':(.014,.057),'Leather':(.058,.043),
         'Metal':(.057,.068),'Peasant':(.071,.057),'Combat':(.049,.131),'T51b':(.045,.065)}
  z+=depth[q.name][0 if front else 1]*(1 if i==0 else .68)
 load=front and 2<=i<=5 or not front and 2<=i<=7
 q.body(0,y,(q.home[0,2]-z*s)/s,lean,yaw,roll)
 u=max(0,1-progress*1.85)
 q.d[0]=rot(-lean*u,0,yaw*.32)
 for j in (1,12,16):q.chain(0,j)
 bend(q,lean,roll,yaw,lean*(.95 if i==0 else .68 if front else .78))
 if front and i<=2:
  # Rest the cheek on the turned side. Rotate about the long axis of
  # the neck after inclination, preserving the original attachment.
  q.d[3]=q.d[3]@rot(z=[-47,-34,-12][i])
 if load:
  # Roll the load-bearing shoulder toward the floor. Fit by shoulder reach.
  for j,side in [(5,1),(9,-1)]:
   if not front and j==9:continue
   q.d[j-1]=rot(0,side*(17 if q.power else 5),0)@q.d[j-1];q.chain(j-1,j)
  for _ in range(9):
   if front:
    x=(.341 if q.power else .308)
    base=[A([side*x,.316 if q.power else .392,.032])*s for side in [1,-1]]
    gap=max(np.linalg.norm(q.p[k]-b)-sum(q.L[k:k+2]) for k,b in zip([5,9],base))
   else:
    base=[A([.416 if q.power else .398,-.134,.032])*s]
    gap=np.linalg.norm(q.p[5]-base[0])-sum(q.L[5:7])
   if gap<0:break
   q.pivot(1,rot(-min(7,145*gap) if front else 0,min(8,185*gap) if not front else 0),[2,3,4,5,8,9])
 for m,(side,j,arm) in enumerate([(1,12,5),(-1,16,9)]):
  turn=rot(angles[i][m],side*7*u,-side*(8 if front else 14))
  width=.209+.144*u if front else .249+.087*u
  dest=A([side*width*s,feet[i][m]*s,surface(q,j,turn)])
  if i==0 or (i==1 and front):
   # Use the mesh sole in the rotated foot basis. Settle just short of full
   # extension, with the shin continuous through the instep.
   a=.443 if front else .399
   if m:a+=.041 if front else -.025
   if i:a-=.055
   turn=rot((-137 if m else -139) if front else (63 if m else 66),
            (12 if front else -12)*side, (26 if front else -23)*side)
   x=a*side*s;h=surface(q,j,turn)
   length=sum(q.L[j:j+2])-(.006 if i else .0027)
   reach=np.sqrt(max(.04,length**2-(x-q.p[j,0])**2-(h-q.p[j,2])**2))
   dest=A([x,q.p[j,1]+reach*(-1 if front else 1),h])
  if front and m and i in (5,6):dest[2]+=.041*s
  # A prone knee points toward the floor, a supine knee toward the sky.
  pole=q.p[j]+A([side*(.23+.23*u),.87*(1-u),(-.5 if front else .9)*u])
  if not front and i in (7,8,9):pole+=A([0,0,.28])
  if front and i<=1:pole=q.p[j]+A([side*.42,.12,-.84])
  if front and 2<=i<=5:pole=q.p[j]+A([side*.61,.43,-.18])
  if front and i in (6,7,8) and not m:pole=q.p[j]+[.16,.59,-.66]
  if front and i in (5,6) and m:pole=q.p[j]+([-.67,.95,-.034] if q.power else [-.96,.68,-.13])
  q.limb(j,dest,pole,turn)
  if load and (front or not m):
   brace(q,arm,side,base[m],(.08,1) if front else (.71 if q.power else .39,1))
  else:
   x,ry,rz,ly,lz=wrists[i]
   end=A([side*x,ly if m else ry,lz if m else rz])*s
   pole=q.p[arm]+[side*.63,-.48,.36 if i<=2 else -.54]
   if i<2:
    pole=q.p[arm]+[side*.73,-.17 if front else -.42,-.19]
    end[0]+=.072*side if q.power else 0
    end[2]=.035*hands.size(q.name)
   q.limb(arm,end,pole,np.eye(3))
   q.shapes[arm]='open' if progress<.8 else 'rest'
   if i<2:
    # Settle the outstretched palms beside the body. No fingertip below ground.
    u0=q.p[arm+2]-q.p[arm+1]
    F=hands.frame([u0[0],u0[1],u0[2]*.06],[0,0,side])
    q.mount(arm,F,'open')


def bend(q,lean,roll=0,yaw=0,neck=None):
 # Repose the spine without rotating the feet or double-transforming the pelvis.
 q.d[1]=rot(-lean,roll,yaw);q.d[2]=rot(-lean*.94,roll,yaw*.8)
 q.d[3]=rot(-lean if neck is None else -neck,roll,yaw*.63)
 q.d[4]=q.d[8]=q.d[1]
 for j,k in [(1,2),(2,3),(1,4),(4,5),(1,8),(8,9)]:q.chain(j,k)
def lead(q,front,i):
 s=q.scale
 if front:
  drop,lean,roll,yaw,fy=[(.04,9,-3,13,.035),(.151,23,9,-9,.068),(.292,57,6,6,.149)][i]
  left=[[-.75,.115,1.49],[-.543,.06,1.77],[-.526,.322,1.079]][i]
  right=[[.514,.149,1.022],[.492,.361,1.183],[.556,.61,.906]][i]
 else:
  drop,lean,roll,yaw,fy=[(.046,-14,9,-17,-.03),(.039,-55,16,-10,-.044)][i]
  left=[[-.681,-.112,1.414],[-.434,-.341,1.964]][i]
  right=[[.538,.147,.924],[.647,.118,1.045]][i]
 q.body(y=fy,drop=drop,pelvis=yaw*.4)
 bend(q,lean,roll,yaw,lean+(8 if front else -16))
 for j,side in [(5,1),(9,-1)]:
  u=right if j==5 else left
  pole=q.p[j]+[side*.48,-.41,-.04]
  if front and j==5:pole=q.p[j]+[.53,-.21,-.88]
  if front and j==9 and i==2:
   pole=q.p[j]+[-.76,-.66,-.02]
   if q.power:
    u=[-.619,.489,1.141];pole=q.p[j]+[-.89,-.32,.21]
  q.hand(j,A(u)*s,38 if j==5 else [89,143,75][i],-side*32,0,pole)
 for j,side in [(12,1),(16,-1)]:
  spread=([.268,.359,.555][i] if front else [.332,.411][i])
  q.foot(j,side*spread,(-.13*i if front else -.038*i)+side*(.049 if front else -.071),.018*i if front else 0,-14*i if front else 0,side*-14,.52)
def fall(q,front,i):
 if i<(3 if front else 2):return lead(q,front,i)
 s=q.scale
 floor(q,front)
 if front:
  if i>=5:return
  q.frames.clear()
  if i==3:
   # Chest hits. The knees are the hinges, the shins continue over them.
   for j,sign in [(13,1),(17,-1)]:
    q.pivot(j,rot(-84 if j==13 else -77,sign*25,sign*6),[j,j+1,j+2])
   if q.name=='Metal':
    # Limit the boot counter-rotation at impact on the deeper plated sole.
    q.d[14]=q.d[15]=q.d[14]@rot(9)
    q.chain(14,15)
   bend(q,93,-4,10,75)
   q.hand(9,A([-.593,.885,.164])*s,66,17);q.hand(5,A([.573,.711,.178])*s,96,-13)
  else:
   # Short recoil of the rib cage. The heels land before the head settles.
   bend(q,84,1,-3,69)
   for j,sign in [(12,1),(16,-1)]:
    q.limb(j,A([sign*.507,-.778,.132])*s,q.p[j]+[sign*.46,.36,-.35],rot(-105,sign*11))
   q.hand(9,A([-.666,.753,.25])*s,57,19);q.hand(5,A([.747,.504,.099])*s,63,-19)
  return
 if i>=9:return
 # The second recoil key is already past horizontal. The pelvis is still
 # airborne as the head arcs down. Heel apex lags the back landing by a key.
 if i<=4:
  q.frames.clear()
  lean=[-113,-108,-96][i-2]
  bend(q,lean,[-5,-3,-1][i-2],[-10,-6,-2][i-2],lean-3)
  for arm,side in [(5,1),(9,-1)]:
   target=([.462,-.471,.464],[.452,-.533,.297],[.431,-.466,.125]) if arm==5 else ([-.553,-.073,.783],[-.635,-.102,.517],[-.656,-.034,.309])
   hand=A(target[i-2])*s
   if arm==5:
    hand[0]=[.519,.526,.552][i-2]*s
    hand[2]+=[0,.018,.116][i-2]*s
   q.limb(arm,hand,q.p[arm]+[side*.72,-.24,-.23],np.eye(3))
   q.mount(arm,hands.frame(hand-q.p[arm+1],[side*.3,0,side]),'open')
 for j,side in [(12,1),(16,-1)]:
  # Asymmetric heel arc, then a much smaller second bounce.
  a=([.195,.587,.849,.249,.154,.131,.111],[.136,.454,.453,.218,.174,.144,.135])[0 if j==12 else 1][i-2]
  y=([.631,.519,.312,.781,.816,.83,.828],[.65,.599,.74,.763,.788,.805,.811])[0 if j==12 else 1][i-2]
  x=[.45,.418,.381,.402,.402,.399,.397][i-2]
  if j==12 and i==4:x,y,a=.382,.194,.964
  pitch=([64,93,134,83,74,71,71] if j==12 else [55,73,72,63,58,57,56])[i-2]
  q.limb(j,A([side*x,y,a])*s,q.p[j]+[side*(.24 if j==12 else .43),.18,.81],rot(pitch,side*4,-side*16))
def terminal(q,name,i):
 # NW is the sole observed view in each strip. Independent contact and
 # follow-through tracks deliberately retain the source holds.
 chunk=name=='Chunk';s=q.scale
 if chunk:
  if i==0:return lead(q,False,0)
  if i<17:
   n=i-1
   lean=[-39,-43,-36,-28,-16,-10,-7,-4,-2,0,2,5,9,14,23,56][n]
   yaw=[-19,-14,-11,-7,-5,2,6,11,17,21,18,12,8,1,-9,-15][n]
   twist=[17,19,18,14,11,8,5,2,-3,-7,-9,-12,-13,-12,-10,-7][n]
   phase=n/15
   drop=[.084,.086,.077,.068,.063,.057,.058,.063,.071,.091,.113,.156,.191,.237,.318,.506][n]
   q.body(.043*sin(6*phase),-.107*phase+.38*phase**4,drop,pelvis=yaw*.49)
   bend(q,lean,twist,yaw,lean-11 if i<14 else lean-18)
   # Stagger, turn, then trail both shins as the torso takes the weight.
   foot=max(0,phase-.48)*1.9
   q.foot(12,.248-.066*foot,-.091-.184*foot,.071*max(0,sin(3*np.pi*phase))+.15*foot**4,-52*foot**4,-6)
   q.foot(16,-.264,.069-.416*foot,.069*max(0,-sin(2*np.pi*phase))+.105*foot**4,-43*foot**4,9)
   lift=[.487,.48,.438,.235,-.017,-.211,-.253,-.19,-.113,.072,.238,.361,.424,.438,.41,.261][n]
   q.hand(9,q.p[9]+A([-.404-.13*(1-abs(lift)*1.9),.03+.305*foot,lift])*s,76+92*lift,pole=q.p[9]+[-.73,-.28,-.25])
   q.hand(5,q.p[5]+A([.532,-.121,-.27+.381*foot])*s,41)
  else:
   u=i-17
   q.body(y=.012,drop=q.home[0,2]/s-[.222,.193,.18,.177,.177][u],pelvis=-12)
   bend(q,[76,82,89,92,92][u],-12,-19,82 if u<=1 else 101)
   q.d[0]=rot(-87,0,-13)
   for j,side in [(12,1),(16,-1)]:
    q.chain(0,j)
    q.limb(j,A([side*(.276 if side==1 else .327),-.823,[.289,.198,.149,.122,.122][u]])*s,q.p[j]+[side*.46,.26,-.37],rot(-131,side*12,side*17))
   q.hand(9,q.p[9]+[-.486,.332,.179 if u==0 else .043],107)
   q.hand(5,q.p[5]+[.491,-.14,.092],63)
 else:
  if i<10:
   hit=[0,.32,.04,1,.13,.38,.17,.97,.15,.57][i]
   lean=[3,9,1,-46,-4,7,-3,-48,-2,-21][i]
   twist=[1,-7,1,13,-4,8,3,15,2,13][i]
   yaw=[-2,3,0,5,-6,5,-4,4,-3,-11][i]
   q.body(.023*twist/10,-.049*hit,.017+.041*hit,pelvis=yaw*.43)
   bend(q,lean,twist,yaw,lean-23*hit)
   q.foot(12,.245,-.062);q.foot(16,-.27,.052)
   q.hand(5,q.p[5]+[.132+.106*hit,-.055,-.616+.081*hit],19*hit,pole=q.p[5]+[.47,-.25,-.46])
   q.hand(9,q.p[9]+[-.137-.102*hit,-.055,-.591+.085*hit],16*hit,pole=q.p[9]+[-.61,-.38,-.38])
  else:
   # Delayed airborne tuck, then heel apex, asymmetric landing and rebound.
   u=i-10
   z=[.391,.314,.217,.192,.181,.176,.175,.175,.175][u]
   q.body(y=.02,drop=q.home[0,2]/s-z,pelvis=4)
   q.d[0]=rot(92,0,3);q.chain(0,1)
   lean=[-114,-105,-92,-89,-94,-91,-89,-89,-89][u]
   bend(q,lean,-7 if u<2 else -2,4,lean-6)
   for j,side in [(12,1),(16,-1)]:
    q.chain(0,j)
    if side==1:
     height=[.213,.698,.889,.461,.273,.229,.192,.178,.178][u]
     y=[.531,.386,.378,.591,.779,.794,.796,.796,.796][u]
    else:
     height=[.245,.625,.491,.319,.276,.262,.244,.224,.224][u]
     y=[.548,.533,.717,.746,.754,.77,.781,.785,.785][u]
    q.limb(j,A([side*.423,y,height])*s,q.p[j]+[side*.4,.21,.81],rot([54,94,117,86,71,75,73,68,68][u],side*9,-side*17))
   for arm,side in [(5,1),(9,-1)]:
    h=([.501,.362,.244,.166,.147,.111,.092,.083,.083] if side>0 else [.712,.442,.194,.053,.118,.071,.041,.038,.038])[u]
    ey=([-.268,-.411,-.514,-.48,-.421,-.405,-.401,-.4,-.4] if side>0 else [.264,.186,.024,-.071,-.11,-.136,-.153,-.159,-.159])[u]
    q.limb(arm,A([side*(.592 if side>0 else .636),ey,h])*s,q.p[arm]+[side*.72,-.24,-.24],np.eye(3))
    distal=q.p[arm+2]-q.p[arm+1]
    q.mount(arm,hands.frame(distal,[side*.11,-.21,side]),'open')
 impact=1 if chunk else 3
 if i>=impact:q.blood=(name,i-impact)
def play(q,k,i):
 q.rest();q.tag='body/'+k+str(i);q.take=k+str(i)
 if k=='Climb':climb(q,i)
 elif k in ['LadderIn','LadderOut']:entry(q,i,k=='LadderOut')
 elif k in ['Back','Forward']:fall(q,k=='Forward',i)
 elif k in ['Prone','Pool','Supine']:floor(q,k!='Supine')
 elif k in ['RiseChest','RiseBack']:floor(q,k=='RiseChest',i/(clips[k]-1))
 else:terminal(q,k,i)
clips.update(LadderIn=5,LadderOut=5)
