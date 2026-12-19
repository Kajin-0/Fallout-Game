"""Unarmed, shared twenty-bone contacts. Terminal clips are independent takes."""
from rig import *
clips=dict(Climb=8,Forward=6,Back=10,Prone=1,Supine=1,Pool=1,RiseChest=11,RiseBack=17,Chest=19,Chunk=22)
def climb(q,i):
 # 425 mm rungs. Subtract root travel from locked world contacts for the atlas.
 s=q.scale;r=i*.10625
 q.climbing=True
 q.body(.036*sin(i*np.pi/4),-.094 if q.power else -.127,.112-.025*cos(i*np.pi/2),-7,9*sin(i*np.pi/4),0,16)
 for j,phase in [(5,0),(9,4)]:
  u=(i+phase)%8;hand=u*.10625
  # reaching hand releases after load transfer to its counterpart
  lift=[0,0,0,0,0,.17,.505,.757][u]
  sy=.283-[0,0,0,0,0,.052,.113,.072][u]
  q.d[j-1]=rot(z=(1 if j==5 else -1)*(39 if q.power else 24))@q.d[j-1];q.chain(j-1,j)
  pos=A([(.245 if j==5 else -.245),sy,(1.70 if q.power else 1.801)-hand+lift])*s
  q.hand(j,pos,134,0,0,q.p[j]+A([.27 if j==5 else -.27,-.26,-.63]))
  q.notes['rungR' if j==5 else 'rungL']=q.sockets[j]+[0,0,r*s]
 for j,phase in [(12,4),(16,0)]:
  u=(i+phase)%8
  z=.450-u*.10625+[0,0,0,0,0,.116,.411,.72][u]
  y=.107-[0,0,0,0,0,.08,.19,.08][u]
  q.foot(j,.169 if j==12 else -.169,y,z,0,0,.44)
  q.notes['stepR' if j==12 else 'stepL']=q.p[j+2]+[0,0,r*s]
def entry(q,i,exit=False):
 # Contact in the first and last pose is identical to the cycle boundary.
 if exit:i=4-i
 climb(q,0)
 u=[0,.18,.54,.86,1][i]
 t=Rot.from_rotvec(Rot.from_matrix(q.d).as_rotvec()*u).as_matrix()
 q.p[0]=blend(q.home[0],q.p[0],u);q.d=t
 for j,k in [(0,1),(1,2),(2,3),(1,4),(4,5),(5,6),(6,7),(1,8),(8,9),(9,10),(10,11),(0,12),(12,13),(13,14),(14,15),(0,16),(16,17),(17,18),(18,19)]:q.chain(j,k)
 q.notes={}
def floor(q,front,progress=0):
 # p=0 is the shared static contact. Roll onto one elbow, tuck, plant, drive up.
 if progress>=1:return
 s=q.scale
 if front:
  params=[[.16,0,92,1,-3,-.845,.134,-.82,.134,.57,.047,.69,.056],
          [.158,.003,89,3,-2,-.85,.132,-.84,.146,.46,.05,.59,.054],
          [.166,.009,81,4,0,-.855,.13,-.826,.145,.303,.044,.43,.052],
          [.18,.016,61,6,2,-.85,.131,-.82,.126,.247,.048,.39,.05],
          [.23,.016,57,7,3,-.85,.131,-.78,.17,.339,.048,.405,.052],
          [.32,.012,53,13,4,-.85,.131,-.63,.145,.339,.048,.405,.053],
          [.437,-.026,43,17,7,-.78,.133,-.03,.103,.37,.082,.44,.236],
          [.545,-.036,36,13,4,-.667,.14,.301,.09,.424,.247,.473,.451],
          [.628,-.019,29,5,0,-.478,.105,.302,.09,.341,.43,.449,.563],
          [.802,.002,9,0,0,-.35,.096,.20,.09,-.04,.656,.14,.702],
          [.945,0,0,0,0,-.02,.09,-.026,.09,-.11,.85,-.10,.85]]
 else:
  params=[[.158,0,-91,0,0,.84,.134,.818,.136,-.438,.066,-.331,.055],
          [.157,0,-82,-4,-5,.83,.135,.8,.137,-.58,.053,-.42,.09],
          [.16,.005,-63,-12,-10,.801,.14,.692,.122,-.552,.054,-.31,.39],
          [.157,0,-39,-19,-11,.722,.117,.531,.101,-.459,.055,-.138,.54],
          [.16,-.055,-20,-22,-8,.69,.134,.353,.093,-.398,.052,.122,.57],
          [.191,-.125,-7,-17,-5,.608,.114,.282,.09,-.307,.054,.442,.549],
          [.237,-.163,10,-11,0,.581,.101,.228,.09,-.264,.063,.61,.524],
          [.285,-.18,19,0,0,.517,.093,.191,.09,-.118,.11,.55,.467],
          [.344,-.154,23,10,0,.469,.09,.135,.09,.163,.2,.567,.56],
          [.414,-.11,32,14,0,.403,.09,-.165,.091,.493,.33,.578,.571],
          [.477,-.05,35,13,0,.395,.09,-.44,.123,.667,.54,.545,.59],
          [.52,0,32,6,-3,.359,.09,-.484,.129,.584,.603,.46,.506],
          [.639,.01,28,0,-1,.328,.09,-.367,.11,.426,.594,.399,.57],
          [.74,.015,19,-3,0,.312,.09,-.281,.093,.276,.621,.33,.58],
          [.812,.008,11,0,0,.216,.09,-.228,.093,.125,.64,.19,.705],
          [.912,0,5,0,0,.103,.09,-.127,.09,-.01,.745,.019,.812],
          [.945,0,0,0,0,-.02,.09,-.026,.09,-.11,.85,-.10,.85]]
 a=PchipInterpolator(np.linspace(0,1,len(params)),params)(progress)
 z,y,lean,yaw,roll,Ry,Rz,Ly,Lz,ry,rz,ly,lz=a
 q.body(0,y,(q.home[0,2]-z*s)/s,lean,yaw,roll,-.64*lean)
 # pelvis and neck align with the spine while on the ground
 rootPitch=lean*max(0,1-progress*2.1)
 q.pivot(0,rot(-rootPitch),[1,12,16])
 q.d[1]=rot(-lean,roll,yaw)
 q.chain(1,2);q.d[2]=rot(-lean*.89,roll,yaw*.4);q.chain(2,3);q.d[3]=rot(-lean*.86,roll,yaw*.2)
 for k in (4,8):q.chain(1,k);q.chain(k,k+1)
 for side,j,fy,fz,hy,hz in [(1,12,Ry,Rz,ry,rz),(-1,16,Ly,Lz,ly,lz)]:
  u=min(1,progress*4)
  pos=A([side*(.355-.13*u),fy,fz])*s
  if front and 0<progress<=.6:
   # Toe support through the press. Keep the trailing ankle on its original spot.
   pos[0]=side*(.355-.12*max(0,(progress-.5)*5))*s
  # drive knees away from the floor during initial roll
  pole=q.p[j]+A([side*(.3+.38*(1-u)),.41+.36*u,(.6 if not front else -.066)*(1-u)])
  q.limb(j,pos,pole,rot((-112 if front else 73)*(1-u),side*14*(1-u),side*6))
  if front and 0<progress<.6:
   q.d[j+2]=q.d[j+3]=rot(-110+55*progress,side*11,side*6);q.chain(j+2,j+3)
  arm=5 if j==12 else 9
  x=side*(.79-min(progress*3,1)*.425)
  if front and .15<progress<.56:
   x=side*.358
   q.hand(arm,A([x,hy,hz])*s,77,side*-12,0,q.p[arm]+[side*.35,-.64,-.19])
   continue
  pitch=(72 if front else -75)*(1-u)+12*u
  q.hand(arm,A([x,hy,hz])*s,pitch,side*-25*(1-u),0,q.p[arm]+A([side*.56,-.57,.07]))
 if front and .19<=progress<=.51:press(q,progress)
def press(q,progress):
 # Fit the actual soles and heel of each palm to one plane. Preserve the
 # reach and shoulder width of short-armed shells and the long civilian boots.
 s=q.scale;owner=q.w.argmax(1)
 for k,side in [(4,1),(8,-1)]:
  q.pivot(k,rot(0,side*(18 if q.power else 7),0),[k+1])
 if q.name in ('Leather','Peasant'):
  q.p[:,2]+=max(0,.05-(progress-.3)*.32)
 wrists={j:A([side*(.309 if not q.power else .352),.367 if not q.power else .301,.074])*s for j,side in [(5,1),(9,-1)]}
 toes={j:q.p[j+2].copy() for j in (12,16)}
 for _ in range(10):
  for j,side in [(5,1),(9,-1)]:
   q.limb(j,wrists[j],q.p[j]+[side*.28,-.66,-.15],rot(76,-side*13,0))
  for j,side in [(12,1),(16,-1)]:
   q.limb(j,toes[j],q.p[j]+[side*.46,.65,-.11],rot(-108,side*8,side*6))
  v=q.deform()
  for j in [12,16]:
   toes[j][2]-=v[(owner==j+2)|(owner==j+3),2].min()
  for j in [5,9]:
   wrists[j][2]-=v[(owner==j+2)|(owner==j+1),2].min()+wrists[j][2]-q.p[j+2,2]
  # Lower the shoulders via spinal flexion if the locked wrist is out of reach.
  extra=max(np.linalg.norm(wrists[j]-q.p[j])-q.L[j]-q.L[j+1] for j in wrists)
  if extra>.002:
   q.pivot(1,rot(-min(12,140*extra)),[2,3,4,5,8,9])
 q.notes.update(loadR=q.p[7],loadL=q.p[11])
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
  right=[[.514,.149,1.022],[.27,.246,1.31],[.531,.51,1.12]][i]
 else:
  drop,lean,roll,yaw,fy=[(.046,-14,9,-17,-.03),(.039,-55,16,-10,-.044)][i]
  left=[[-.681,-.112,1.414],[-.434,-.341,1.964]][i]
  right=[[.538,.147,.924],[.647,.118,1.045]][i]
 q.body(y=fy,drop=drop,pelvis=yaw*.4)
 bend(q,lean,roll,yaw,lean+(8 if front else -16))
 for j,side in [(5,1),(9,-1)]:
  u=right if j==5 else left
  q.hand(j,A(u)*s,38 if j==5 else [89,143,75][i],-side*32,0,q.p[j]+[side*.48,-.41,-.04])
 for j,side in [(12,1),(16,-1)]:
  spread=([.268,.359,.555][i] if front else [.332,.411][i])
  q.foot(j,side*spread,(-.13*i if front else -.038*i)+side*(.049 if front else -.071),.018*i if front else 0,-14*i if front else 0,side*-14,.52)
def fall(q,front,i):
 if i<(3 if front else 2):return lead(q,front,i)
 s=q.scale
 floor(q,front)
 if front:
  if i>=5:return
  if i==3:
   # Chest hits. The knees are the hinges, the shins continue over them.
   for j,sign in [(13,1),(17,-1)]:
    q.pivot(j,rot(-91 if j==13 else -84,sign*36,sign*9),[j,j+1,j+2])
   bend(q,93,-4,10,75)
   q.hand(9,A([-.611,.79,.184])*s,66,17);q.hand(5,A([.564,.514,.264])*s,96,-13)
  else:
   # Short recoil of the rib cage. The heels land before the head settles.
   bend(q,84,1,-3,69)
   for j,sign in [(12,1),(16,-1)]:
    q.limb(j,A([sign*.507,-.778,.132])*s,q.p[j]+[sign*.64,-.26,.02],rot(-105,sign*11))
   q.hand(9,A([-.666,.753,.25])*s,57,19);q.hand(5,A([.747,.504,.099])*s,63,-19)
  return
 if i>=9:return
 # The second recoil key is already past horizontal. The pelvis is still
 # airborne as the head arcs down. Heel apex lags the back landing by a key.
 if i<=4:
  lean=[-113,-108,-96][i-2]
  bend(q,lean,[-5,-3,-1][i-2],[-10,-6,-2][i-2],lean-3)
  for arm,side in [(5,1),(9,-1)]:
   target=([.646,-.546,.366],[.442,-.664,.202],[.598,-.598,.089]) if arm==5 else ([-.752,-.322,.829],[-.794,-.296,.485],[-.814,-.21,.239])
   q.hand(arm,A(target[i-2])*s,-53,-side*23,0,q.p[arm]+[side*.5,.04,-.23])
 for j,side in [(12,1),(16,-1)]:
  # Asymmetric heel arc, then a much smaller second bounce.
  a=([.111,.602,.849,.201,.136,.164,.132],[.10,.532,.464,.15,.134,.142,.133])[0 if j==12 else 1][i-2]
  y=([.631,.519,.312,.811,.84,.835,.84],[.65,.599,.74,.808,.818,.817,.818])[0 if j==12 else 1][i-2]
  x=[.45,.42,.369,.39,.36,.36,.355][i-2]
  q.limb(j,A([side*x,y,a])*s,q.p[j]+[side*.46,.18,.81],rot(65-53*a,side*13,side*8))
def terminal(q,name,i):
 chunk=name=='Chunk';impact=1 if chunk else 3;collapse=16 if chunk else 10
 s=q.scale
 if chunk and i>=16:
  if i==16:
   # Knees fold and both feet trail the torso as he pitches forward.
   q.body(y=.14,drop=.33,lean=52,yaw=-12,roll=-6,look=6)
   bend(q,55,-8,-12,39)
   q.foot(12,.234,-.375,.18,-39);q.foot(16,-.257,-.221,.04,-24)
   q.hand(9,q.p[9]+[-.484,.312,.247],117)
  else:
   floor(q,True)
   bend(q,[73,79,87,91,91][i-17],-12,-18,76 if i<=18 else 93)
   q.hand(9,q.p[9]+[-.465,.22,.13 if i==17 else -.026],107)
   for j,side in [(12,1),(16,-1)]:
    q.limb(j,A([side*.255,-.832,.215 if i==17 else .143])*s,q.p[j]+[side*.46,.46,.07],rot(-95))
  q.hand(5,q.p[5]+[.48,-.267,.165],51)
 elif not chunk and i>=collapse:
  fall(q,False,[2,3,4,5,6,7,8,9,9][i-collapse])
 elif chunk:
  if i==0:return lead(q,False,0)
  # A violent initial snap, twist, stagger and ratcheting loss of balance.
  j=i-1
  lean=[-47,-53,-42,-31,-21,-14,-9,-6,-7,-5,-2,0,4,9,15][j]
  yaw=[-8,-6,-4,-6,-7,-3,1,9,14,17,21,17,8,1,-8][j]
  t=j/14
  q.body(.065*sin(8*t),-.174*t,.074+.076*t,pelvis=yaw*.53)
  bend(q,lean,14*cos(5*t),yaw,lean-17)
  q.foot(12,.263-.07*t,-.123*min(1,t*3),.075*max(0,sin(3*np.pi*t)))
  q.foot(16,-.311+.061*t,.074-.312*max(0,(t-.5)*2),.077*max(0,-sin(2*np.pi*t)))
  q.hand(5,q.p[5]+[.547,.084,-.071-.19*sin(t*np.pi)],41)
  q.hand(9,q.p[9]+[-.464,-.038,.479-.74*sin(t*np.pi)],76+48*cos(t*2*np.pi))
 else:
  f=[0,.42,0,1,.29,.04,.06,.82,.12,.27][i]
  q.body(.023*f,-.059*f,.017+.046*f,pelvis=-8*f)
  bend(q,6-41*f,3+11*f,-14*f,4-54*f)
  q.foot(12,.267,-.04);q.foot(16,-.279,.04)
  q.hand(5,q.p[5]+[.15+.228*f,.06,-.603+.33*f],18*f)
  q.hand(9,q.p[9]+[-.137-.217*f,-.024,-.601+.258*f],-24*f)
 if i>=impact:q.blood=(name,i-impact)
def play(q,k,i):
 q.rest()
 if k=='Climb':climb(q,i)
 elif k in ['LadderIn','LadderOut']:entry(q,i,k=='LadderOut')
 elif k in ['Back','Forward']:fall(q,k=='Forward',i)
 elif k in ['Prone','Pool','Supine']:floor(q,k!='Supine')
 elif k in ['RiseChest','RiseBack']:floor(q,k=='RiseChest',i/(clips[k]-1))
 else:terminal(q,k,i)
clips.update(LadderIn=5,LadderOut=5)
