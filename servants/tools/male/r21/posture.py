"""Stance in the common character space. No screen-dependent controls."""
import numpy as np
from rig import align,rot,A

# Pelvic advance and rise, trunk pitch, scapular travel, elbow and cuff advance.
# Translations in mm. The foot transforms are the original pose constraints.
STAND = {
    'Metal': (-8,12,-1.25,0.6,-19,-39),
    'Jacket': (2,1,-.7,1.7,4,-32),
    'Leather': (-7,11,-1.1,1.,-21,-57),
    'Combat': (-21,11,-1.6,-.2,-40,-67)
}

# Shoulder depression (degrees), lateral cuff and cuff height (mm).
DRAPE = {
    'Metal': (1.25,-14,2), 'Jacket': (1.25,-4,-4),
    'Leather': (3.6,-14,-6), 'Combat': (1.25,-4,2)
}

def arms(r,j,p,d,wrist,elbow):
    r.limb(j,wrist,elbow,d[j+2])
    for h in [j,j+1]:
        r.d[h]=align(p[h+1]-p[h],r.p[h+1]-r.p[h])@d[h]

def pose(r,m,factor=1.,tune='final'):
    """Transport by the armature's own rest orientation, preserving segment lengths."""
    if factor==0:return m.copy()
    r.rest()
    p=r.p=m[:,:3,3].copy()
    d=r.d=m[:,:3,:3]@r.zero[:,:3,:3].transpose(0,2,1)
    p=p.copy();d=d.copy()
    f=factor*dict(soft=.60,medium=1.,strong=1.45,final=1.)[tune]
    advance,lift,pitch,shoulder,elbow,cuff=A(STAND[r.name])*f
    depression,outward,height=DRAPE[r.name]
    r.p[0]+=A([0.,advance,lift])*.001
    r.chain(0,1)
    r.d[1]=rot(x=-pitch)@d[1]
    r.d[2]=rot(x=-.6*pitch)@d[2]
    for j in (12,16):
        r.chain(0,j)
        r.limb(j,p[j+2],p[j+1],d[j+2])
        for h in (j,j+1):
            r.d[h]=align(p[h+1]-p[h],r.p[h+1]-r.p[h])@d[h]
        r.p[j+3]=p[j+3]
        r.d[j+3]=d[j+3]
    r.chain(1,2);r.chain(2,3)
    for j,s in [(5,1),(9,-1)]:
        r.chain(1,j-1)
        r.d[j-1]=rot(z=s*shoulder,y=s*depression*f)@d[j-1]
        r.chain(j-1,j)
        aim=p[j+2]+A([s*outward*f,cuff,height*f])*.001
        pole=p[j+1]+A([s*.003*f,elbow*.001,0])
        if j==9 and r.name=='Jacket':
            aim+=A([0,-.029,-.004])*f
            pole[1]-=.015*f
        arms(r,j,p,d,aim,pole)
    assert np.max(abs(r.p[[14,15,18,19]]-p[[14,15,18,19]]))<.00002
    return r.matrices()
