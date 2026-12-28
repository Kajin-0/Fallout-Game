"""Joint roll is solved in transported bone frames. No Euler winding.
The load-bearing side of a floor contact is kept in place during the release.
"""
from motion22 import *
from math import radians
def phase(a,b,axis):
    a,b=hands.plane(a,axis),hands.plane(b,axis)
    return np.rad2deg(np.arctan2(np.cross(a,b)@axis,a@b))
def about(axis,value):return Rot.from_rotvec(axis*radians(value)).as_matrix()
def up(x,j):return unit(x.p[j+1]-x.p[j])
def axis(x,j):return -x.d[j+2,:,2]
def project(x,j):
    return hands.plane(x.d[j,:,0],up(x,j))
def axial(x,j,amount):
    x.d[j]=about(up(x,j),amount)@x.d[j]
def distribute(take,j,lo,hi):
    # Plan an axial change around the free hand's changing longitudinal axis
    # instead of spinning the thumb through a half-turn on a single sample.
    seq=take[lo:hi+1];first=seq[0].d[j+2,:,0].copy();m=[first]
    for a,b in zip(seq,seq[1:]):
        m.append(align(axis(a,j),axis(b,j))@m[-1])
    target=phase(m[-1],seq[-1].d[j+2,:,0],axis(seq[-1],j))
    for i,x in enumerate(seq[1:-1],1):
        u=i/(hi-lo)
        v=axis(x,j)
        change=phase(x.d[j+2,:,0],m[i],v)+target*u
        x.d[j+2]=about(v,change)@x.d[j+2]

def torso(q,b):
    for x in ordered(b):
        # The reach correction in the historic push-up displaced children
        # around bone 1 but did not move that bone's own material frame.
        if x.clip in ('RiseChest','RiseBack'):
            expected=x.d[1]@(q.home[2]-q.home[1])
            actual=x.p[2]-x.p[1]
            x.d[1]=align(expected,actual)@x.d[1]
        if x.k=='classic/interact':
            for j in [14,18]:
                x.p[j+1]=x.p[j]+x.d[j]@(q.home[j+1]-q.home[j])
        # Neck limit, most active during the kick. Preserve the line of sight.
        delta=x.d[3]@x.d[1].T
        if degrees(delta)>66:
            x.d[3]=turn(x.d[1],x.d[3],66/float(degrees(delta)))
    for k,j,lo,hi in [
        ('Back',9,1,5),('Back',5,1,5),('Forward',9,1,4),
        ('Chest',9,6,12),('Chest',5,7,12),('Chunk',9,0,3),
        ('RiseBack',5,0,3)]:
        distribute(b['body/'+k],j,lo,hi)
    distribute(b['spear/Throw'],9,5,8)
    distribute(b['spear/Equip'],5,0,2)

def cuff(q,b):
    from controls22 import update,swivel,clampWrist
    # The supporting wrist leaves the floor outside the bent knee, then
    # drops in front of it after the elbow has cleared the moving thigh.
    for i in (8,9,10,11):
        x=b['body/RiseBack'][i]
        old=x.p[7].copy();D=x.d[7].copy()
        p=old+np.array([( .071,-.049,.062),(.093,-.046,.118),(.072,.017,.122),(.033,.013,.046)][i-8])*q.scale
        v=x.p[6]-x.p[5];U=up(x,6)
        update(q,x,5,p,v+[.10,-.025,.018])
        x.d[7]=align(U,up(x,6))@D
        if i==8:
            x.d[7]=turn(x.d[7],b['body/RiseBack'][7].d[7],.39)
        clampWrist(x,5,44)
    for i in (6,7,8):
        x=b['body/RiseChest'][i]
        U=up(x,10)
        update(q,x,9,x.p[11]+np.array([-.072,.015,.038])*q.scale*(1 if i==7 else .65),x.p[10]-x.p[9]+[-.12,.01,.025])
        x.d[11]=align(U,up(x,10))@x.d[11]
        for j in [5,9]:
            if i==6:
                x.d[j+2]=turn(x.d[j+2],b['body/RiseChest'][5].d[j+2],.28)
                clampWrist(x,j,38)
    if 'classic/interact' in b:
        for i,open_ in enumerate((0,2,6,13,17,11,5,1,0)):
            # Open the knee as the elbow passes inside it. The ankle,
            # sole, toe joint and rear knee keep the authored contact.
            if open_:swivel(q,b['classic/interact'][i],12,open_)
        for i in (2,3,4,5):
            x=b['classic/interact'][i]
            U=up(x,6)
            update(q,x,5,x.p[7]+np.array([.046,.024,.002])*q.scale*([.4,1,.4,.24][i-2]),x.p[6]-x.p[5]+[.052,.01,-.04])
            x.d[7]=align(U,up(x,6))@x.d[7]

def rotation(x,j):
    U,V=up(x,j),up(x,j+1)
    # Share pronation from the upper sleeve through the radius to the
    # mounted hand. The hint from the elbow hinge fades near extension.
    hint=phase(project(x,j),np.cross(U,V),U)
    flex=angle(U,V)
    a=project(x,j+1)
    base=align(U,V)@project(x,j)
    palm=align(axis(x,j),V)@x.d[j+2,:,0]
    swing=phase(base,palm,V)
    hinge=np.clip(hint,-68,68)*min(1.,max(0.,(flex-9)/42.))
    delta=np.clip(.32*hinge+.14*swing,-46,46)
    if abs(swing)>122:delta=np.sign(swing)*max(37,abs(delta))
    axial(x,j,delta)
    base=align(U,V)@project(x,j)
    rot=phase(base,palm,V)
    ideal=about(V,np.clip(rot*.78,-85,85))@base
    axial(x,j+1,phase(a,ideal,V))
def smooth(seq,j,amount=.35):
    if len(seq)<3:return
    # Smooth axial motion only, preserving all end points and angular travel
    # that comes from the bone direction itself.
    error=[]
    for a,b in zip(seq,seq[1:]):
        transported=align(up(a,j),up(b,j))@project(a,j)
        error.append(phase(transported,project(b,j),up(b,j)))
    n=len(error)-1
    weight=amount*(1.+np.minimum(6,np.abs(error)/41)**2)
    L=np.diag(1+weight[:-1]+weight[1:])-np.diag(weight[1:-1],1)-np.diag(weight[1:-1],-1)
    adj=np.linalg.solve(L,np.diff(np.asarray(error)*weight))
    for x,y in zip(seq[1:-1],adj):axial(x,j,np.clip(y,-29,29))
def arms(q,b):
    from joints22 import clips
    for x in ordered(b):
        if x.k in ('classic/shift',)or x.clip=='Run':continue
        for j in (5,9):rotation(x,j)
    for k,seq in clips(b):
        if k.startswith('classic/shift') or '/Run' in k:continue
        for j in (5,6,9,10):
            smooth(seq,j,.45 if '/Fire' in k else .29)
def balance(q,b):
    torso(q,b)
    seated(q,b)
    cuff(q,b)
    arms(q,b)

def seated(q,b):
    from controls22 import update
    # On rising, roll across the sit bones then tip forward as the feet
    # take weight. Pivot about the first lumbar joint, retaining both soles.
    for x in b['body/RiseBack'][4:13]:
        degrees_=[4,8,14,21,26,23,17,11,5][x.i-4]
        x.d[0]=x.d[0]@rot(degrees_)
        x.p[0]=x.p[1]-x.d[0]@(q.home[1]-q.home[0])
        for j in [12,16]:
            p=x.p[j].copy()
            x.p[j]=x.p[0]+x.d[0]@(q.home[j]-q.home[0])
            x.d[j]=align(x.p[j+1]-p,x.p[j+1]-x.p[j])@x.d[j]
            update(q,x,j,x.p[j+2].copy(),x.p[j+1]-x.p[j])
            x.p[j+3]=x.p[j+2]+x.d[j+2]@(q.home[j+3]-q.home[j+2])
