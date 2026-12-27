"""Editable caravan reaction tracks. Original 133, strips 6 and 7.

World axes after the accepted production bind. The hips absorb the
marked spread while the support ankle stays in the unstruck footprint.
No code rotates the actor's facing or articulates the head.
"""
import numpy as np
from native_reactions import placement
from rig import align

# Each tuple is one source exposure. Root displacement (m), pelvis and
# spine degrees, free boot displacement (m), left and right arm aims.
# The last source cell in both strips is the registered resting pose.
HIT = (
    ((.012,.033,-.025),(2,4,-3),(9,5,-8),(-.025,.058,.024),
     ((-.34,.35,-.72),(-.28,.72,-.63)),((.34,-.32,-.77),(.20,-.13,-.91))),
    ((.029,.274,-.081),(10,10,-8),(30,18,-19),(-.094,.632,.036),
     ((-.50,.77,.28),(-.31,.75,.67)),((.58,-.52,-.68),(.21,-.20,-.92))),
    ((.025,.237,-.083),(9,9,-7),(26,14,-16),(-.079,.571,.031),
     ((-.42,.78,.19),(-.27,.94,.18)),((.49,-.49,-.71),(.17,-.12,-.96))),
    ((.012,.134,-.047),(5,6,-4),(17,11,-11),(-.048,.322,.028),
     ((-.42,.77,-.12),(-.20,.89,-.37)),((.31,-.30,-.88),(.16,-.02,-.98))),
    None
)
HIT_REAR = (
    ((.016,-.054,-.024),(2,3,6),(7,3,7),(.039,-.133,.065),
     ((-.29,.34,-.82),(-.16,.53,-.74)),((.34,-.31,-.84),(.22,-.19,-.95))),
    ((.043,-.146,-.048),(4,6,5),(13,17,5),(.133,-.701,.199),
     ((-.53,.81,.07),(-.40,.85,.43)),((.45,-.62,-.68),(.27,-.37,-.87))),
    ((.039,-.132,-.048),(4,6,5),(11,14,6),(.111,-.635,.167),
     ((-.49,.81,-.14),(-.27,.96,.28)),((.46,-.53,-.67),(.24,-.39,-.90))),
    ((.028,-.103,-.041),(2,5,5),(9,10,6),(.100,-.520,.115),
     ((-.51,.76,-.20),(-.24,.87,.24)),((.41,-.47,-.82),(.20,-.36,-.90))),
    ((.014,-.043,-.036),(1,3,3),(5,6,5),(.053,-.254,.058),
     ((-.32,.61,-.59),(-.13,.84,-.55)),((.23,-.31,-.92),(.18,-.13,-.96))),
    None
)


def arm(rig,side,aim):
    for bone,end,target in zip(('upper','forearm'),('forearm','palm'),aim):
        name=bone+'.'+side
        p=rig.at(name)
        d=rig.at(end+'.'+side)-p
        correction=placement(p,align(d,np.array(target,dtype=float)))
        ids=rig.descendants(name)
        if bone=='upper':
            ids.append(rig.names.index('sleeve.'+side))
        rig.m[ids]=correction @ rig.m[ids]


def reaction(rig,key,i):
    if rig.actor!='VaultFemale':raise ValueError('Unregistered rig')
    rig.reset()
    step={'Hit':HIT,'Hit2':HIT_REAR}[key][i]
    if step is None:
        rig.locked=list(rig.native.feet)
        return rig.m
    drift,hips,back,travel,left,right=step
    rig.m[:,:3,3]+=np.array(drift)
    rig.turn('pelvis',hips)
    rig.turn('chest',back)
    foot='L' if key=='Hit' else 'R'
    for side,aim in zip('LR',(left,right)):
        arm(rig,side,aim)
        s=1 if side=='R' else -1
        rig.plant('thigh.'+side,'shin.'+side,'boot.'+side,np.array([.17*s,1.,0.]),
                  np.array(travel) if side==foot else None)
    return rig.m
