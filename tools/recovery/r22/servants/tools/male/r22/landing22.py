"""Support the cuirass on its actual back plate at impact.
Cloth-only actors can rest directly on the scapula. Raised or spiked
shoulders require different trunk angles, wrist contacts and neck release.
"""
from motion22 import *
from balance22 import about
from controls22 import swivel,update
def pitch(x,amount,neck=0):
    # The hip end and the leg chain stay anchored. In world space the
    # acromia and both arms travel with the chest, then the head settles.
    axis=unit(np.cross(x.p[2]-x.p[1],[0.,0.,1.]))
    R=about(axis,amount)
    x.p[2:12]=x.p[1]+(x.p[2:12]-x.p[1])@R.T
    x.d[1:12]=R@x.d[1:12]
    if neck:
        C=about(axis,-neck)
        x.p[3]=x.p[2]+C@(x.p[3]-x.p[2])
        x.d[2:4]=C@x.d[2:4]
def floor_arms(q,x,offsets):
    from registration22 import offset_arm
    for j,(delta,elbow,spin) in zip([5,9],offsets):
        offset_arm(q,x,j,np.array(delta)*.001,np.array(elbow)*.001,spin,.57)
def metal(q,b):
    from registration22 import offset_arm
    from ground22 import Soles
    feet=Soles(q)
    for x in ordered(b):
        clip=x.clip;i=x.i
        # Let the pelvis absorb the bend before twisting the thigh
        # against the bottom belt. The ankle and toe contacts stay put.
        from seat22 import rise
        if clip=='Back' and i in [1,2]:rise(q,x,0,0,8. if i==1 else 3.)
        if clip=='Chunk' and i in (1,2):rise(q,x,0,0,5.)
        if clip=='Chest' and 10<=i<=12:rise(q,x,0,0,[4,12,4][i-10])
        if clip=='RiseBack' and 8<=i<=11:
            rise(q,x,*[(17,0,0),(21,-3,-6),(25,-12,-4),(12,-5,-2)][i-8])
        if x.k=='classic/shift' and i in (8,9,10):swivel(q,x,12,[2,5,2][i-8])
        if clip=='Climb' and i in (2,3,4):
            swivel(q,x,12,[1.5,4.,1.5][i-2])
        if clip=='Run' and i<20:
            for j in (12,16):
                flex(q,x,j,110.,.407,.71,.45)
                phase=(i+(10 if j==12 else 0))%20
                if phase<3:
                    delta=np.array([1 if j==12 else -1,0.,0.]) * [.038,.024,.008][phase]
                    update(q,x,j,x.p[j+2]+delta,x.p[j+1]-x.p[j]+.4*delta)
                    x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
        if clip=='Chunk':
            if i in (13,14,15):swivel(q,x,16,[3.,8.,2.][i-13])
            if i in (14,15,16,17):swivel(q,x,12,[4.,11.,16.,6.][i-14])
            if i==14:x.offset([0.,0.,.024])
        if clip=='RiseChest' and 6<=i<=8:swivel(q,x,12,[9.,23.,9.][i-6])
        if clip=='RiseBack' and 9<=i<=11:swivel(q,x,16,[-3.,-7.,-3.][i-9])
        if x.k=='classic/interact' and 1<=i<=6:
            close(q,x,feet,*[
                (8,2,-4,-1,1,-1,4),
                (32,17,-14,-4,5,-2,18,-1),
                (68,37,-27,-8,12,-5,33,-2),
                (87,76,-34,-11,8,-7,52,-5),
                (51,27,-19,-6,6,-4,27,-2),
                (16,6,-5,-2,2,-1,6)][i-1])
        if clip=='Back' and i in [2,3,4]:
            pitch(x,[11.1,11.25,6.][i-2],[9.,13.,8.][i-2])
        if (clip=='Back' and i>=5) or clip=='Supine' or (clip=='RiseBack' and i==0):
            pitch(x,5.9,20.)
            floor_arms(q,x,[([0,0,0],[0,0,31],0),([0,0,21],[0,0,39],0)])
        if clip=='Chest' and i>=11:
            pitch(x,[3.0,8.0,6.7,7.4,7.,6.5,6.5,6.5][i-11],[3.,14.,17.,20.,20.,20.,20.,20.][i-11])
            if i>=14:
                m=[.27,.78,1.,1.,1.][i-14]
                for j in [5,9]:offset_arm(q,x,j,[0,0,.020*m],[0,0,.039*m],steer=.56)
        if x.k=='classic/react' and i==4:pitch(x,6.4,18.)
        if clip=='RiseBack' and i==1:offset_arm(q,x,9,[0.,0.,.032],[0.,0.,.052],steer=.65)
        if clip=='Forward' and i==3:pitch(x,1.72)
        if clip=='Forward' and i==5 or clip in ('Prone','Pool') or clip=='RiseChest' and i==0:
            pitch(x,1.92)
        if clip=='Chunk' and i>=18:
            a=.42 if i==18 else 1.
            pitch(x,1.3*a)
            offset_arm(q,x,9,np.array([-.109,.051,.010])*a,np.array([-.032,.047,.045])*a,steer=.7)
        if clip=='RiseChest' and i==1:offset_arm(q,x,9,[0,0,.019],[0,0,.027],steer=.62)
        if clip=='Chunk' and i>=17 or clip=='RiseChest' and i in (0,1) or clip=='Forward' and i==5 or clip in ('Prone','Pool'):
            # At a toe-down landing a shin spike can arrive before the toe.
            if clip=='Chunk' and i==17:x.offset(np.array([0.,0.,.009]))
            if clip=='Chunk' and i>=18:x.offset(np.array([0.,0.,.003]))
    return b
def greaves(q,b):
    # After fitting the toe targets, settle on the lowest rigid point,
    # including a spike proud of the actual sole surface.
    for name in ['body/Forward:5','body/Prone:0','body/Pool:0','body/RiseChest:0','body/RiseChest:1',*[f'body/Chunk:{i}' for i in range(14,22)]]:
        x=key(b,name);x.apply(q)
        z=q.deform()[q.w[:,12:].sum(1)>.55,2].min()
        if z<0.:x.offset([0.,0.,-z])
    return b

def flex(q,x,j,stop,r,k,heel):
    a=x.p[j+1]-x.p[j];c=x.p[j+2]-x.p[j+1]
    ang=angle(a,c)
    if ang<=stop:return
    axis=unit(np.cross(a,c))
    turn=(ang-stop)*r
    U=about(axis,turn*(1-k));L=about(axis,-turn*k)
    x.p[j+1]=x.p[j]+U@a
    x.p[j+2]=x.p[j+1]+L@c
    x.d[j]=U@x.d[j];x.d[j+1]=L@x.d[j+1]
    B=about(axis,-turn*heel)
    x.d[j+2:j+4]=B@x.d[j+2:j+4]
    x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
def rocker(q,x,S,amount,spin,back=0):
    ankle=x.p[18].copy()
    ray=x.p[17]-x.p[16]
    surface=S.points(x,1)
    stop=surface[surface[:,2].argmin()]
    D=about(np.array([1.,0.,0.]),amount)
    x.d[18:20]=D@x.d[18:20]
    p=stop+D@(ankle-stop)+[0.,-back,0.]
    update(q,x,16,p,ray,spin=spin)
    x.p[19]=x.p[18]+x.d[18]@(q.home[19]-q.home[18])
    target=x.p[18].copy()
    target[2]-=S.floor(x)[1]
    update(q,x,16,target,x.p[17]-x.p[16])
    x.p[19]=x.p[18]+x.d[18]@(q.home[19]-q.home[18])
def close(q,x,S,height,advance,tilt,bend,lift,pole,push=0.,right=0.):
    from seat22 import uncurl
    from balance22 import up
    old=x.p.copy()
    x.p[:12]+=.001*q.scale*np.array([0.,advance,height])
    x.d[0]=x.d[0]@rot(tilt)
    x.p[0]=x.p[1]-x.d[0]@(q.home[1]-q.home[0])
    for j in (12,16):
        x.p[j]=x.p[0]+x.d[0]@(q.home[j]-q.home[0])
        x.d[j]=align(old[j+1]-old[j],old[j+1]-x.p[j])@x.d[j]
        err=update(q,x,j,old[j+2],old[j+1]-x.p[j])
        assert err<.00005,(x.label,err)
    uncurl(q,x,bend)
    # Both hands converge around the pickup, keeping the right fingers
    # low and the left wrist outside the greave.
    for j in (5,9):
        a=x.p[j+1]-x.p[j]
        target=old[j+2]+.001*np.array([0. if j==5 else push,advance*.8,0.])
        goal=x.d[j+2].copy()
        reach=update(q,x,j,target,a)
        x.d[j+2]=align(-goal[:,2],up(x,j+1))@goal if reach>.03 else goal
    rocker(q,x,S,lift,pole)
    if right:swivel(q,x,12,right)
