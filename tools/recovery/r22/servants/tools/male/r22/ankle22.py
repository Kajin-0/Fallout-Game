"""Carry the boot through the airborne part of the prone recovery.
The leg turns outward before planting. A straight interpolation of the
world-space boot misses that turn and concentrates it all in the ankle.
"""
from motion22 import *
from arcs22 import axial,dial
from controls22 import update

def lift(q,b):
    # Roll the lower leg at release, while the toe is still on the ground.
    # On the two unloaded keys allow the boot to follow the tibia.
    for i,roll,follow in ((4,6.,0.),(5,8.,.61),(6,0.,.50)):
        x=b['body/RiseChest'][i]
        if roll:axial(x,17,roll)
        if not follow:continue
        D=turn(x.d[18],x.d[17],follow)@x.d[18].T
        x.d[18:20]=D@x.d[18:20]
        x.p[19]=x.p[18]+x.d[18]@(q.home[19]-q.home[18])
    return b

def gather(q,x,t):
    # Open the arc at mid-swing. Preserve both extremities and guide
    # tibial roll across the steepest change of knee angle.
    w=np.sin(np.pi*t)
    delta=q.scale*w*np.array([-.027,-.043,.008])
    update(q,x,16,x.p[18]+delta,x.p[17]-x.p[16],spin=-4*w)
    x.p[19]=x.p[18]+x.d[18]@(q.home[19]-q.home[18])
    axial(x,17,w*(10.-dial(q,x,17)))
