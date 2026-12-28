"""Clear the raised knee while getting off the floor.
Preserve planted hands, heel and toe locations in world space.
"""
from motion22 import *
from controls22 import update,swivel,clampWrist
from balance22 import about,up

def uncurl(q,x,rx,rz=0.,ry=0.,pin=()):
    R=rot(z=rz)@rot(rx,ry)
    past=x.p.copy()
    x.p[2:12]=x.p[1]+(past[2:12]-x.p[1])@R.T
    x.d[1:12]=R@x.d[1:12]
    R=rot(-.60*rx,-.60*ry,-.54*rz)
    x.d[2:4]=R@x.d[2:4]
    x.p[3]=x.p[2]+x.d[2]@(q.home[3]-q.home[2])
    for j in pin:
        r=R@x.d[j+2]
        err=update(q,x,j,past[j+2],x.p[j+1]-x.p[j])
        x.d[j+2]=r
    return x

def splay(q,x,right=0,left=0,rx=0,rz=0,ry=0):
    if right:swivel(q,x,12,right)
    if left:swivel(q,x,16,left)
    if rx or rz or ry:uncurl(q,x,rx,rz,ry)
    return x

def rise(q,x,height=0,advance=0,tilt=0):
    old=x.p.copy()
    lift=q.scale*.001*np.array([0.,advance,height])
    x.p[:12]+=lift
    x.d[0]=x.d[0]@rot(tilt)
    x.p[0]=x.p[1]-x.d[0]@(q.home[1]-q.home[0])
    for j in (12,16):
        x.p[j]=x.p[0]+x.d[0]@(q.home[j]-q.home[0])
        x.d[j]=align(old[j+1]-old[j],old[j+1]-x.p[j])@x.d[j]
        err=update(q,x,j,old[j+2],old[j+1]-x.p[j])
        assert err<.00005,(x.label,err)
    if x.i<8:
        update(q,x,5,old[7],old[6]-x.p[5])
    return x

def roll(q,b):
    # Roll forward across the pelvis. The free knee bends *after* the
    # supporting palm has arrived. As the hand releases, transfer weight
    # to the planted boot and start rising before the thigh meets the belt.
    for i,(h,t,a,r,l,p,y) in enumerate([
        (0,0,4,0,-1,0,0),(0,0,12,0,-3,0,0),(0,0,13,0,-4,0,0),
        (69,34,11,5,-5,5,-6),(103,43,9,8,-11,5,-9),
        (103,51,8,7,-13,2,-9),(64,38,6,5,-9,1,-6),
        (21,14,2,2,-3,0,-3)],5):
        x=b['body/RiseBack'][i]
        rise(q,x,h,t,a)
        splay(q,x,r,l,p,y)
    from registration22 import offset_arm
    for i,dy in [(1,.006),(2,.009)]:
        offset_arm(q,b['body/RiseBack'][i],5,[0,0,dy],[0.,0.,dy],steer=.04)
    for clip,items in [('body/RiseBack',[(7,.012),(8,.032),(9,.014)]),
                       ('classic/interact',[(5,.012),(6,.022),(7,.009)])]:
        for i,dx in items:offset_arm(q,b[clip][i],9,[-dx,.002,0.],steer=.41)
    # Free arm to the outside of the left knee. The loaded right
    # fingers still follow the registered pickup position.
    for i,w in [(1,.07),(2,.57),(3,1.),(4,1.),(5,.53),(6,.09)]:
        offset_arm(q,b['classic/interact'][i],9,[-.087*w,0,0],[-.135*w,0,0],steer=.4)
    for i,k in [(2,1),(3,3),(4,6),(5,3),(6,1)]:
        swivel(q,b['classic/interact'][i],12,k)
    for i,k in [(10,6),(11,14),(12,6)]:swivel(q,b['body/Chest'][i],12,k)
    for lab in ['body/Forward:5','body/RiseChest:0','body/Pool:0','body/Prone:0']:
        x=key(b,lab)
        # Allow the left clavicle to follow the reaching arm as he
        # lands. The scapula used to retract away from the fingers.
        past=x.p[9]-x.p[8]
        u=up(x,10)
        target=unit([-1.,-.062/.220,-.062])*mag(past)
        x.d[8]=align(past,target)@x.d[8]
        before=x.p[10]-x.p[9]
        x.p[9]=x.p[8]+target
        x.d[9]=align(before,x.p[10]-x.p[9])@x.d[9]
        dx=-.336-x.p[9,0]
        dy=np.sqrt((sum(q.L[9:11])-.006)**2-dx**2-(x.p[9,2]-.043)**2)
        update(q,x,9,[-.336,x.p[9,1]+dy,.043],[-1.,0.,.10])
        x.d[11]=align(u,up(x,10))@x.d[11]
    return b
