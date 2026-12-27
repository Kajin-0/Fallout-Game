"""Find elbow branches that clear the body and the rigid armour shell.

The protected head partition is absent from the body controls. These
constraints span the pelvis, breast plate, upper ribs and power plant.
"""
import numpy as np
from kinetics import axis_distance

# Conservative centre-line clearance including the sleeve, in metres.
MINIMUM={'Vault':.211,'Combat':.252,'Metal':.258,'Leather':.237,'Jacket':.224,'Peasant':.229,'T51b':.258}


def penalty(q,elbows,wrists,extra=0.):
    # Segment closest points catch an elbow on the far side of the body
    # even when the elbow and wrist are both outside the breast plate.
    a,b,c,d=np.broadcast_arrays(q.p[0],q.p[2],elbows,wrists)
    required=MINIMUM[q.name]+extra
    depth=axis_distance(a,b,c,d)
    cost=1570*np.maximum(0.,required-depth)**2
    if q.name in ('Combat','Metal'):
        high=d[...,2]
        along=np.clip((high-q.p[0,2])/(q.p[2,2]-q.p[0,2]),0,1)
        cost+=224*np.maximum(0.,required+.024*along-depth)**2
    return cost


def clearance(q,j):
    return float(axis_distance(q.p[0],q.p[2],q.p[j+1],q.p[j+2]))
