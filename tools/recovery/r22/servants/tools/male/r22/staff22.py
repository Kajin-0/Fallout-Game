"""Fit the common draw against the six projected spear shafts.
The shaft is rigid. Reach and roll are solved at the right palm, retaining
the measured contact point even if the arm reaches its extension limit.
"""
from coil22 import *
targets=[
    ([.421,-.219,1.774],[-.015,.044,-.998]),
    ([.416,-.108,1.867],[-.181,-.472,-.864]),
    ([.384,-.026,1.941],[-.456,-.781,-.437]),
    ([.485,.065,1.811],[-.745,-.642,.129]),
    ([.596,.043,1.460],[-.685,-.444,.584]),
    ([.534,-.161,1.166],[-.354,-.23,.910])]
def attach(q,x,target,guide,tau=0,spin=0,amount=1.0,weight=1.):
    p,D=frame(x)
    direction=D[:,1]
    delta=turn(np.eye(3),align(direction,unit(np.array(guide))),amount)
    F=delta@D
    prev=x.socket(q.name,5)
    c=mix(prev,np.array(target),weight)
    shift=delta@(p-prev)
    P=about(F[:,1],tau)@delta@x.palm(q.name,5)
    slack=grasp(q,x,5,c,P,x.kinds[0],x.p[6]-x.p[5],spin)
    p[:]=x.socket(q.name,5)+shift
    D[:]=F
    x.points['tip']=p+D@[0,length['spear'],0]
    return slack
def expose(q,b):
    opts=[(-39,31),(-11,5),(0,-12),(-32,-55),(-3,-5),(-12,18)]
    for i,(x,(pos,g),(a,c))in enumerate(zip(b['spear/Equip'][3:],targets,opts)):
        attach(q,x,pos,g,a,c)
        roll(q,x,5,*[(77,66),(68,65),(50,53),(41,55),(35,45),(23,26)][i])
    return b
