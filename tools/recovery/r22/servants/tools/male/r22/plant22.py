"""Set back, plant, strike and recover. Use material travel at the ball
of the boot to anchor the trailing foot through heel lift and return."""
from controls22 import *
from ground22 import Soles
def leg(q,x,j,target):
    dist=update(q,x,j,target,x.p[j+1]-x.p[j],slack=.000002)
    x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
    assert dist<.0001,(q.name,x.label,j,dist)
def support(q,x,j,h,xy,s):
    v=s.points(x,j==16)
    leg(q,x,j,np.r_[xy,x.p[j+2,2]+h-min(v[:,2])])
def roll(q,s,a,b):
    # Median material motion of just the vertices nearest the floor.
    A,B=[s.points(x,0) for x in (a,b)]
    z=A[:,2]+B[:,2]
    t=z<z.min()+.003
    return np.median((A-B)[t,:2],axis=0)+b.p[14,:2]
def tilt(q,x,alpha):
    D=rot(alpha)
    c=x.socket(q.name,5)
    P=D@x.palm(q.name,5)
    p,F=frame(x)
    p[:]=c+D@(p-c)
    F[:]=D@F
    err=grasp(q,x,5,c,P,'choke:-0.95' if x.i in (0,7) else x.kinds[0],x.p[6]-x.p[5])
    assert err<.00005,(x.label,err)
    p[:]+=x.socket(q.name,5)-c
    x.points['tip']=p+F@[0,length['spear'],0]
def brace(q,b):
    from balance22 import about
    for k in ('Thrust','Near','Low'):
        for i in [0,7]:
            x=b['spear/'+k][i]
            p,F=frame(x)
            c=x.socket(q.name,5)
            P=about(F[:,1],-12.)@x.palm(q.name,5)
            err=grasp(q,x,5,c,P,x.kinds[0],x.p[6]-x.p[5],23 if i==0 else 0.)
            assert err<.00001
    return b
def clearance(q,b):
    # The jacket's leather cuff reaches further down the radial side.
    from registration22 import remount
    for k in ('Thrust','Near','Low'):
        for i,w in [(0,.061),(7,.050)]:
            x=b['spear/'+k][i]
            remount(q,x,[0,w,w*.18],both=False)
    return b
# Wind-up and gathering steps. Distances are in mm, angles in degrees.
#             pelvis        pitch  lead foot (dx,y,lift)   grip       pitch roll   free hand       pole
LOAD={
 0: ((18,-107, 2),  6, (  0, 67,  0), ( 19, -65, 47), -3.,  14, (45,-202,  42),  9),
 1: ((47,-157, 5), 10, ( 85,-45, 15), ( 58, -90, 75), -2.,  36, ( 9, -65,-100), 23),
 2: ((64,-169,82), 14, (128,126,167), (-55,-185,-13),-4.2, -34, ( 9, -86, -52), 60),
 6: ((36, -74,32),  5, (104,-24, 56), (  6, -19, -4),  0.,   6, (15, -52, -21),  0),
 7: ((16,-110,30),  8, (  0, 67,  0), ( 14, -61,  4), -3.,  13, (46,-150, -14),  0)}

def load_step(q,x,soles):
    """Balance over the rear foot before driving forward off the toe.
    Keeps all three reach choices and the front-foot landing unchanged.
    """
    from registration22 import remount,offset_arm
    shift,pitch,(cross,y,h),grip,angle,roll,hand,spin=LOAD[x.i]
    rear,lead=x.p[[14,18]].copy()
    x.offset(np.array(shift)*.001)
    right,left=x.p[[7,11]].copy()
    # Open the upper chest and keep looking toward the mark.
    r=rot(pitch)
    x.p[2:12]=(x.p[2:12]-x.p[1])@r.T+x.p[1]
    x.d[1:12]=r@x.d[1:12]
    x.d[2:4]=rot(-.55*pitch)@x.d[2:4]
    x.p[3]=x.p[2]+x.d[2]@(q.home[3]-q.home[2])
    # Independent pitch of the rigid shaft about its grip.
    x.d[7]=r.T@x.d[7]
    diff=x.p[7]-right
    x.prop[:3]+=diff
    remount(q,x,np.array(grip)*.001-diff,both=False)
    tilt(q,x,angle)
    swivel(q,x,5,roll)
    # The elbow leads the loose wrist on the way out. This selects
    # the forward branch of the large turn into the counter-swing.
    offset_arm(q,x,9,np.array(hand)*.001+left-x.p[11],spin=spin,steer=.90)
    clampWrist(x,9,25.)
    leg(q,x,12,rear)
    support(q,x,16,h*.001,[lead[0]+cross*.001,y*.001],soles)

def plant(q,b):
    from registration22 import remount
    s=Soles(q)
    for clip in ('Thrust','Near','Low'):
        seq=b['spear/'+clip]
        sole=seq[8].p[18,:2]
        seq[0].offset(np.array([0.,0.,.017]))
        seq[1].offset(np.array([0.,-.035,.055]))
        seq[2].offset(np.array([0.,-.035,.092]))
        remount(q,seq[0],[.037,-.055,-.025],both=False)
        remount(q,seq[1],[.143,-.103,-.136],both=False)
        remount(q,seq[2],[.056,-.012,.006],both=False)
        remount(q,seq[6],[.018,-.034,-.034],both=False)
        remount(q,seq[7],[.020,-.077,.019],both=False)
        for i,alpha in [(0,5.5),(1,0),(2,5),(5,2.5),(6,5),(7,5.5)]:tilt(q,seq[i],alpha)
        if clip!='Thrust':
            seq[7]=b['spear/Thrust'][7].copy()
            seq[7].k='spear/'+clip
        support(q,seq[0],12,.060,[.245,-.196],s)
        support(q,seq[0],16,0,sole,s)
        support(q,seq[1],16,.011,[-.254,.080],s)
        support(q,seq[1],12,0,[.214,-.323],s)
        # Strike position, release time and all three reach options stay fixed.
        keep=seq[3].p[18,:2].copy()
        for i in range(2,8):
            x=seq[i]
            if i in (2,3,4,5):
                for j in (14,15):x.d[j]=turn(np.eye(3),x.d[j],[.74,.51,.54,.78][i-2])
                x.p[15]=x.p[14]+x.d[14]@(q.home[15]-q.home[14])
            if i==2:
                support(q,x,16,.197,[-.229,.386],s)
            if i==5:
                x.offset(np.array([.0,.036,.063]))
                remount(q,x,[0,-.092,.004],both=False)
                support(q,x,16,0,keep,s)
            elif i==6:
                support(q,x,16,.110,[-.239,.236],s)
            elif i==7:
                support(q,x,16,0,sole,s)
            support(q,x,12,0,roll(q,s,seq[i-1],x),s)
    brace(q,b)
    for clip in ('Thrust','Near','Low'):
        for i in LOAD:load_step(q,b['spear/'+clip][i],s)
    return b
def inbetween(q,a,b,x,t):
    if a.weapon!='spear' or a.clip not in ('Thrust','Low','Near'):return
    # No backward skate as the rear foot closes after the lunge.
    if a.i==0:
        leg(q,x,16,a.p[18]+max(0.,(t-.75)*4.)*(b.p[18]-a.p[18]))
    if a.i==7:
        base=mix(a.p[14],b.p[14],t)
        leg(q,x,12,base+np.r_[0.,0.,.087*q.scale*np.sin(np.pi*t)])
