"""Two independent takes for the Vault rig. Metres, +Y forward, +Z up."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from rig import A, rot, unit, align, hands
from body import bend

LENGTH={'Ripped':22,'Explode':19}
DT=.095
def curve(controls,i):
    return PchipInterpolator([r[0] for r in controls],[r[1:] for r in controls])(i)
def smooth(u):
    s=np.clip(u,0,1)
    return s*s*(3-2*s)
def view(k,t):
    return round(22.5+5.5*smooth((t-(11 if k=='Ripped' else 6))/(6 if k=='Ripped' else 8)),5)

# Lean, side bend, twist, pelvis pitch. The three impulses arrive separately.
SPINE=[
 (0,-10,10,-7,0),(1,-31,24,-17,0),(2,-26,14,-12,0),
 (3,-45,-12,19,0),(4,-30,-2,11,0),(5,-30,17,-6,0),(6,-23,15,-8,0),
 (7,-15,10,-6,0),(8,-6,3,-7,0),(9,-6,3,-8,0),
 (10,-9,6,-9,0),(11,-13,10,-8,-3),(12,-15,11,-6,-9),
 (13,-11,9,-4,-15),(14,-6,6,-5,-18),(15,9,1,-7,-26),
 (16,49,-6,-9,-54),(17,94,-4,-8,-82),(18,89,1,-7,-86),
 (19,94,2,-6,-90),(20,93,2,-6,-90),(21,93,2,-6,-90)]
# Wrist relative to shoulder. The right arm trails the body then folds
# outside the ribs as the chest makes contact.
RIGHT=[
 (0,.21,.015,-.509),(1,.282,-.067,-.483),(2,.323,-.049,-.452),
 (3,.461,.012,-.254),(4,.388,.05,-.366),(5,.261,-.012,-.487),
 (6,.327,-.003,-.433),(7,.40,.028,-.336),(8,.46,.05,-.236),
 (9,.523,.066,-.174),(10,.535,.092,-.097),(11,.520,.101,-.012),
 (12,.49,.112,.146),(13,.45,.164,.247),(14,.408,.238,.272),
 (15,.342,.309,.244),(16,.224,.431,.056),(17,.197,.437,-.10),
 (18,.194,.445,-.141),(19,.171,.465,-.141),(20,.157,.456,-.143),(21,.157,.456,-.143)]
LEFT=[(0,-.37,.079,-.292),(1,-.316,.07,.349),(2,-.425,.099,.316),
      (3,-.482,.026,.18),(5,-.465,0,-.20),(21,-.38,0,-.21)]
# Successive pivots are the ball of the foot, then knee, then thigh.
# Hip and shin angles measured from downward, positive toward the toes.
LEGS=[(11,35,-35,-22,-.113),(12,30,-57,-43,-.159),
      (13,17,-79,-69,-.179),(14,9,-114,-87,-.19),
      (15,-3,-114,-93,-.183),(16,-28,-111,-101,-.159),
      (17,-68,-106,-111,-.15),(18,-76,-102,-110,-.129),
      (19,-71,-105,-118,-.118),(20,-69,-105,-119,-.114),(21,-69,-105,-119,-.114)]
def legs(q,i):
    a,b,pitch,y=curve(LEGS,i)
    def segment(angle,side,out):
        angle=np.radians(angle)
        return unit(A([side*out,np.sin(angle),-np.cos(angle)]))
    # Reconstruct pelvis travel from a rotating shin of fixed length.
    s=float(smooth((i-11)/5))
    u=segment(a,1,.168);v=segment(b,1,.043)
    offset=-u*q.L[12]-v*q.L[13]
    q.p[0]=A([.018+.034*s,y+offset[1],.186+offset[2]])
    for j,side in [(12,1),(16,-1)]:
        q.chain(0,j)
        delta=side*float(smooth((i-11)/3))
        # Offset the patellas and give the trailing heel a brief kick.
        flick=(1 if side==1 else .28)*np.exp(-((i-17.35)/.79)**2)
        knee=segment(a+delta*(1-s)*3,side,.15+side*.052)
        shin=segment(b-12*flick+delta*1.4+(1-side)*1.75*smooth((i-17)/3),side,.036+.11*side*s)
        for index,d in [(j,knee),(j+1,shin)]:
            q.d[index]=align(q.home[index+1]-q.home[index],d)
            q.p[index+1]=q.p[index]+q.L[index]*d
        q.d[j+2]=q.d[j+3]=rot(pitch-10*flick,side*(6+13*s)+10*s,side*9-6*s)
        q.chain(j+2,j+3)

def arm(q,j,delta,pole,relax=0):
    p=q.p[j]
    q.limb(j,p+delta,p+pole,np.eye(3))
    direction=unit(q.p[j+2]-q.p[j+1])
    side=1 if j==5 else -1
    up=unit(A([1.,0,side*.47]))
    radial=align(unit(A([side*.47,.14,-1.])),direction)@up
    if relax>0:
        # Rest the outside of the hand on the floor.
        direction[2]*=1-.92*relax
        radial=radial*(1-relax)+A([.95,-.1,-.07])*relax
    q.mount(j,hands.frame(direction,radial),'open')

def pose(q,k,i):
    q.rest()
    q.tag='body/'+k+str(i)
    # Explode's shell separates from the evaluated third sample. Its parts
    # then use independent world transforms, including the articulated head.
    if k=='Explode':
        t=min(i,2)
        q.body(.011*t,-.009*t,.028-.007*t,pelvis=-3*t)
        bend(q,-3-6*t,4+4*t,-6+2*t,-5-12*t)
        q.foot(12,.236,-.067,yaw=-6)
        q.foot(16,-.229,.025,yaw=6)
        arm(q,9,A([-.363-.017*t,.151,-.313+.038*t]),[-.51,-.36,-.43])
        arm(q,5,A([.174+.048*t,.031,-.515+.026*t]),[.41,-.33,-.56])
    else:
        lean,roll,yaw,hip=curve(SPINE,i)
        x,y,drop=curve([(0,0,0,.025),(1,.021,-.023,.049),(2,.009,-.017,.03),
                       (3,-.026,-.049,.052),(4,-.014,-.019,.03),(5,.018,-.03,.015),
                       (6,.024,-.018,.016),(8,.003,.002,.035),(10,.018,.018,.039),
                       (11,.018,.014,.084),(12,.019,.037,.126),(21,0,0,.74)],i)
        q.body(x,y,drop)
        q.d[0]=rot(hip,0,yaw*.44)
        if i<12:
            for j in (12,16):q.chain(0,j)
            u=smooth((i-9)/2)
            q.foot(12,.232,-.078-.027*u,.064*u,-23*u,-7)
            q.foot(16,-.24,.039-.052*u,.033*u,-12*u,8)
        else:legs(q,i)
        q.chain(0,1)
        bend(q,lean,roll,yaw,lean-[7,13,4,9,4][min(4,i)])
        relax=smooth((i-15)/2)
        # An elbow-led rebound follows the second hit. The wrist lags
        # behind the elbow until the final reaching motion.
        lift=curve([(0,0),(1,0),(3,.68),(5,.55),(8,.55),(11,.39),(14,0),(21,0)],i)[0]
        arm(q,5,curve(RIGHT,i),[.62,-.3+.17*lift,-.35+.132*relax+lift],relax)
        arm(q,9,curve(LEFT,i),[-.52,-.35,-.41])
    q.settle()
    return q
