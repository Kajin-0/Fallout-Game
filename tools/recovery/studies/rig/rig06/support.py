"""Ground path and real sole contact for the two wardrobes.

The plant track gives the ankle position if the full sole were flat. The
actual target is translated by the roll around the corresponding tread edge.
Only in swing is it unconstrained. Angles in degrees, distances in scene units.
"""
from kinematics import *
STEP=84*202/(104*148*4)
PACE=44.5/179.
def pace(human):return PACE if human else STEP
def phase(i,s):return (i-(2 if s=='R' else 6))%8
def flat_at(c,s):
    return np.array([c['stance'+s]*(1 if s=='R' else -1),c['stride'+s]])
def roll(axis,amount,verts):
    # Piecewise no-slip motion of the convex sole facing the floor.
    # Crossing from one edge to another changes the instantaneous pivot.
    q=rad(amount);sign=1. if axis=='heel' else -1.
    u,v=verts[0]
    movement=u-u*cos(q)+v*sin(q)
    for y,z in verts[1:]:
        a=sign*math.atan2(z-v,abs(y-u))
        if sign*(q-a)<=0:break
        dy,dz=y-u,z-v
        movement+=dy*(cos(a)-cos(q))-dz*(sin(a)-sin(q))
        u,v=y,z
    return movement
def rolling(p,f,human):
    sole,heel,toe=flats(human)
    if p>0:
        profile=[(heel,-sole)]+([(-.078,-.08)] if human else [(-.134514,-.119),(-.138,-.114)])
        return roll('heel',p,profile)
    profile=[(toe-BALL,DROP-sole)]+([(.077,-.023),(.093,-.0160778)] if human else [(.19327,-.0609729),(.196,-.0567836)])
    # Translation of the flex joint, then roll of the forefoot.
    return BALL*(1.-cos(rad(p)))-DROP*sin(rad(p))+roll('toe',min(0.,p+f),profile)
def diff(c,s):
    d=rolling(c['pitch'+s],c['flex'+s],c.get('human',False));t=rad(c['toe'+s])
    return np.array([-d*sin(t),d*cos(t)])
def flat(c,s):
    return flat_at(c,s)-diff(c,s)
def plant(c,s,xy):
    x,y=np.asarray(xy)+diff(c,s)
    c['stance'+s]=float(x if s=='R' else -x);c['stride'+s]=float(y)
    c['lift'+s]=0.
def settle(c,record=False):
    # Solve the vertical pelvis envelope from both legs without changing
    # length. The short smooth knee margin avoids a singular straight leg.
    m=rz(c['hips'])@ry(c['bank'])
    raw=c['height']
    for s,j in SIDES:
        dx,dy,dz=m@[j*HIP,0.,0.]
        x=j*c['stance'+s]-dx-c['side'];y=c['stride'+s]-dy-c['advance']
        z=footheight(c['pitch'+s],c['flex'+s],c.get('human',False))+c['lift'+s]-dz
        b=z+math.sqrt(max(0.,(THIGH+SHIN-.0039)**2-x*x-y*y))
        e=c['height']-b
        if e>-.0028:c['height']-=e if e>=.0028 else (e+.0028)**2/.0112
    if record:return c,raw-c['height']
    return c
def complete(c,human):
    c=dict(c,human=human)
    c.setdefault('bracket',0.)
    for s in 'RL':
        c.setdefault('travel'+s,0.)
        c.setdefault('mount'+s,c['reach'+s])
        c.setdefault('adduct'+s,4.);c.setdefault('palm'+s,-3.);c.setdefault('pronate'+s,0.)
    return c
