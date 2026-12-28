"""Bend-plane continuity at near extension, with the original hand anchors."""
from impact22 import *
from arcs22 import pole_arc,dial

def recover(q,b):
    # Don't let the nearly straight arm take the transverse solution
    # for a single step while walking out of the lowered carry.
    u=b['pistol/Walk'][5]
    p=b['pistol/Stop5']
    swivel(q,p[0],5,pole_arc(u,p[0],p[1],5,1.))
    # The throwing elbow passes through a straight release preparation.
    # Move its direction change across the two neighbouring arcs.
    seq=b['spear/Throw']
    swivel(q,seq[2],5,-78.)

def burst(q,b):
    # Snap back on the two successive hits. Both arms travel with the
    # ribs while the pelvis remains over the same two planted boots.
    from coil22 import roll
    for i in (3,7):
        x=b['body/Chest'][i]
        R=rot(-9.,0,-22.)
        x.p[2:12]=x.p[1]+(x.p[2:12]-x.p[1])@R.T
        x.d[1:12]=R@x.d[1:12]
        x.d[3]=rot(2,0,13)@x.d[3]
        # Flex toward the front. The far forearm recedes into the
        # northwest projection instead of bending back on itself.
        steer(q,x,5,[.242,.320,-.406],[.41,-.80,-.58],1.)
        steer(q,x,9,[-.217,.073,-.528],[-.44,-.71,-.50],.91)
        for j,turning in [(5,18.),(9,-26.)]:
            old=up(x,j+1)
            swivel(q,x,j,turning)
            x.d[j+2]=align(old,up(x,j+1))@x.d[j+2]
        roll(q,x,5,12,-7,2)
        roll(q,x,9,11,4,-3)
    return b

def followthrough(q,b):
    recover(q,b)
    return burst(q,b)
