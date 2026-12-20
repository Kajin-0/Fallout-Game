"""Two NW takes. Numbering follows strip cells, including undamaged anticipation."""
from rig import *
def chest(q,i):
 s=q.scale
 if i<10:
  hit=[0,.31,.04,1,.13,.38,.17,.98,.15,.55][i]
  lean=[-7,-16,-5,-36,-8,-16,-9,-37,-10,-23][i]
  roll=[5,6,6,-21,4,10,7,-21,7,14][i]
  yaw=[-8,-14,-6,41,-8,-10,-5,41,-6,-13][i]
  q.body([.01,.026,.019,-.068,.004,.005,-.01,-.073,.01,.024][i],-.039*hit,.018+.054*hit,pelvis=yaw*.48)
  bend(q,lean,roll,yaw,lean-22*hit)
  q.foot(12,.219,-.057);q.foot(16,-.232,.045)
  for arm,side in [(5,1),(9,-1)]:
   width=[.083,.184,.149,.091,.153,.258,.206,.09,.146,.211][i]
   reach=[.61,.612,.644,.58,.607,.61,.608,.581,.61,.53][i]
   delta=[side*width,-.002,-reach]
   if i in (3,7):
    delta=[.223,-.091,-.481] if side>0 else [-.286,.12,-.548]
   if i==9:delta=[side*.289,.063,-.555]
   q.hand(arm,q.p[arm]+A(delta)*s,14*hit,pole=q.p[arm]+[side*.25,-.18,-.77] if i==9 else q.p[arm]+[side*.19,-.07,-.85])
   if i==9:
    ray=unit(q.p[arm+2]-q.p[arm+1])
    q.mount(arm,hands.frame(ray+[0,.29,.16],[.58,-side*.57,-side*.4]),'open')
  return
 # Flex hips before full extension. Feet travel through very different arcs.
 u=i-10
 z=[.403,.364,.251,.181,.19,.183,.18,.18,.18][u]
 yaw=[-14,-14,-12,-9,-10,-10,-10,-10,-10][u]
 q.body(x=.026,y=-.031,drop=q.home[0,2]/s-z)
 q.d[0]=rot([71,88,93,91,89,89,89,89,89][u],0,yaw*.67)
 q.chain(0,1)
 lean=[-96,-98,-96,-92,-94,-92,-91,-91,-91][u]
 bend(q,lean,[1,-6,-6,-5,-4,-4,-4,-4,-4][u],yaw,lean+[9,4,0,4,-3,1,2,2,2][u])
 q.d[3]=q.d[3]@rot([0,0,12,20,21,24,26,26,26][u],0,[0,6,17,4,24,8,9,9,9][u])
 for j,side in [(12,1),(16,-1)]:
  q.chain(0,j)
  if side>0:
   h=[.334,.882,.943,.461,.301,.237,.154,.102,.102][u]
   y=[.326,.507,.431,.738,.81,.814,.818,.818,.818][u]
   x=[.212,.267,.318,.388,.381,.386,.39,.39,.39][u]
   pitch=[38,97,129,86,69,74,73,68,68][u]
  else:
   h=[.213,.614,.545,.349,.293,.245,.163,.098,.098][u]
   y=[.624,.624,.754,.819,.823,.827,.826,.821,.821][u]
   x=[.213,.248,.303,.321,.335,.332,.324,.322,.322][u]
   pitch=[24,82,84,74,72,70,62,58,58][u]
  if u>=3:
   # Boot fan closes on the second bounce. The right leg settles
   # longitudinally and the other is externally rotated.
   w=[.48,.77,.94,1,1,1][u-3]
   x=blend(x,.503 if side>0 else .14,w)
   y=blend(y,.794 if side>0 else .886,w)
   h=blend(h,.105 if side>0 else .119,w)
   pitch=blend(pitch,61 if side>0 else 47,w)
  pole=q.p[j]+A([side*(.17 if u<2 else .36),.46 if u==0 else .22,.84])
  q.limb(j,A([side*x,y,h])*s,pole,rot(pitch,side*10,-side*11))
 for arm,side in [(5,1),(9,-1)]:
  if side>0:
   x,y,h=[(.44,-.29,.59),(.46,-.38,.49),(.549,-.355,.213),(.597,-.321,.127),(.614,-.302,.113),(.619,-.304,.091),(.608,-.201,.081),(.608,-.201,.081),(.608,-.201,.081)][u]
  else:
   x,y,h=[(.508,-.089,.898),(.528,-.192,.748),(.608,-.24,.236),(.65,-.351,.061),(.655,-.37,.083),(.676,-.391,.053),(.683,-.412,.05),(.683,-.412,.05),(.683,-.412,.05)][u]
  if u>=3:
   u0=[.5,.79,.98,1,1,1][u-3]
   x,y,h=blend([x,y,h],[.503,-.248,.044] if side>0 else [.591,-.238,.052],u0)
  q.limb(arm,A([side*x,y,h])*s,q.p[arm]+[side*.78,-.5 if u<3 else -.26,-.19],np.eye(3))
  distal=q.p[arm+2]-q.p[arm+1]
  normal=[.24,-.42,-side]
  if u==0:normal=[.67,-side*.4,-side*.67]
  if u==1:normal=[.47,-side*.39,-side*.88]
  q.mount(arm,hands.frame(distal,normal),'open')
def chunk(q,i):
 s=q.scale
 # Carry the same pelvis, active arm and joint poles through the knee impact.
 lean=[-10,-49,-49,-33,-21,-15,-14,-14,-8,-8,-8,-12,-11,-11,-7,-2,65,86,90,91,91,91][i]
 yaw=[-8,-28,-24,-17,-14,-12,-11,-10,-9,-13,-14,-12,-9,-6,-5,-10,-24,-18,-19,-19,-19,-19][i]
 roll=[16,18,21,18,14,15,14,13,3,3,4,9,11,13,4,-3,10,-6,-3,-1,-1,-1][i]
 drop=[.051,.089,.093,.085,.078,.064,.061,.062,.062,.066,.067,.074,.158,.295,.452,.47,.533,.677,.747,.758,.758,.758][i]
 fore=[0,-.031,-.043,-.041,-.026,-.016,-.009,-.013,-.018,-.026,-.039,-.048,.008,.056,.104,.132,.129,.059,.018,0,0,0][i]
 side=[0,-.023,-.031,-.03,-.026,-.018,-.015,-.01,0,.011,.021,.028,.012,-.011,-.027,-.044,-.041,-.017,0,0,0,0][i]
 q.body(side,fore,drop)
 q.d[0]=rot(-[0,0,0,0,0,0,0,0,0,0,0,2,9,13,15,21,44,72,86,89,89,89][i],0,yaw*.86)
 for j in (1,12,16):q.chain(0,j)
 bend(q,lean,roll,yaw,lean-(7 if i<16 else [7,12,6,-2,-2,-2][i-16]))
 if i>=17:q.d[3]=q.d[3]@rot(-3,0,-min(51,19+18*(i-17)))
 if i<11:
  q.foot(12,.226,-.119,.073*max(0,sin(np.pi*i/5)),-4,-9)
  q.foot(16,-.23,.067,.047*max(0,-sin(np.pi*i/5)),0,5)
 else:
  t=i-11
  # Advance onto the toe, then onto both knees. Pelvis follows the shins.
  for j,d in [(12,1),(16,-1)]:
   # Stagger the dropped knees. The heels trail on the floor plane,
   # then swing up as the pelvis passes the supporting knee.
   x,y,h=([
    (.24,-.158,.166),(.254,-.215,.163),(.213,-.308,.144),(.182,-.351,.242),
    (.181,-.354,.236),(.201,-.384,.237),(.23,-.66,.204),(.197,-.872,.159),
    (.144,-.906,.153),(.144,-.906,.153),(.144,-.906,.153)] if d>0 else [
    (-.192,.044,.157),(-.139,-.064,.151),(-.065,-.186,.153),(-.034,-.248,.248),
    (-.013,-.245,.228),(-.052,-.275,.235),(-.068,-.605,.189),(-.20,-.805,.169),
    (-.171,-.832,.152),(-.171,-.832,.152),(-.171,-.832,.152)])[t]
   lateral=([.12,.05,-.012,-.08,-.09,-.115,-.22,-.33,-.56,-.56,-.56] if d>0 else
            [-.11,-.04,.017,.05,.07,.14,.53,.59,.76,.76,.76])[t]
   pole=q.p[j]+[lateral,1.1 if t<5 else .48,[0,0,-.1,-.32,-.6,-.84,-.96,-1,-1,-1,-1][t]]
   q.limb(j,A([x,y,h])*s,pole,rot([-21,-34,-51,-63,-79,-94,-111,-117,-116,-116,-116][t],d*11,4*d))
 # Delayed sweep of the free hand, elbow leading. No replacement of the
 # right arm on the final held cells.
 lift=[-.116,.621,.616,.55,.134,-.198,-.217,-.197,-.164,-.076,.104,.325,.437,.435,.448,.444,.323,.165,.077,.032,.032,.032][i]
 reach=[.579,.095,.114,.162,.498,.512,.492,.491,.488,.474,.41,.357,.353,.32,.312,.314,.374,.388,.344,.331,.331,.331][i]
 ahead=[-.011,.014,.032,.061,.043,.028,.019,.03,.045,.038,.046,.087,.197,.223,.25,.262,.31,.342,.379,.407,.407,.407][i]
 if i<17:
  if i==16:lift=.104;reach=.343;ahead=.214
  q.hand(9,q.p[9]+A([-reach*(1-min(.29,max(0,i-12)*.082)),ahead*(1-.21*min(1,max(0,i-12))),lift])*s,84+87*lift,pole=q.p[9]+[-.675,-.37,-.39])
 else:
  # Left wrist drops around the shoulder onto the ulnar edge.
  end=A([[-.213,.636,.192],[-.181,.666,.087],[-.138,.651,.051],[-.138,.651,.051],[-.138,.651,.051]][i-17])*s
  q.limb(9,end,q.p[9]+[-.58,-.485,-.3],np.eye(3))
  ray=q.p[11]-q.p[10]
  q.mount(9,hands.frame([ray[0]+.064,ray[1],ray[2]*.36],[.53,-.25,-1]),'open')
 q.hand(5,q.p[5]+A([.45 if i else .174,.033,-.41 if i<6 else -.26 if i<13 else .046 if i<17 else .131])*s,46,pole=q.p[5]+[.53,.095,-.25])
def play_terminal(q,name,i):
 (chest if name=='Chest' else chunk)(q,i)
 # Physical root travel on the floor. One trajectory shared by all
 # cameras. The lifted boots carry forward momentum into contact.
 if name=='Chest' and i>=10:
  dx,dy=[(.255,.201),(.366,.413),(.353,.474),(.313,.439),(.33,.427)][min(4,i-10)]
  q.p+=A([dx,dy,0])*q.scale
 if name=='Chunk' and i>=12:
  dx,dy=[(.029,.02),(.061,.062),(.137,.157),(.227,.275),(.25,.35),(.247,.445),(.279,.666),(.272,.731)][min(7,i-12)]
  q.p+=A([dx,dy,0])*q.scale
 impact=1 if name=='Chunk' else 3
 if i>=impact:q.blood=(name,i-impact)
def bend(*args):
 from body import bend as apply
 apply(*args)
