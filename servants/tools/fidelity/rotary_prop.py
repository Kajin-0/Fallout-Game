"""Shared held class observed in strips 95 through 102.

The side strips show a low receiver, an elevated forward support and
parallel exposed tubes with two wide bands. Hidden barrel count and
depth are inferred. The trigger hand is the local origin, in metres.
"""
from functools import lru_cache
import numpy as np
from props import Geometry,rot
from support_props import rail

AXIS=-.129
LENGTH=1.068
REAR=.046
SUPPORT=(-.094,.291,.091)
GUNMETAL=(69,73,62,28)
DARK=(32,36,31,16)
GREEN=(90,92,70,42)
EDGE=(145,148,121,47)
SHINE=(195,191,157,71)


@lru_cache(None)
def model():
    g=Geometry()
    # Rear control, toggle housing and receiver. The body is visibly
    # broader than the cluster beneath the support hand.
    g.box([0,.013,-.022],[.041,.058,.136],DARK,rot(12))
    g.box([0,.041,-.071],[.068,.149,.056],GUNMETAL)
    def hub(lo,hi,r,mat,tip=None):
        g.tube([0,(lo+hi)/2,AXIS],r,hi-lo,mat,20,r2=tip)
    hub(.021,.103,.078,GREEN,.127)
    hub(.096,.375,.131,GREEN)
    hub(.114,.151,.138,EDGE)
    hub(.28,.311,.138,GUNMETAL)
    hub(.341,.406,.143,EDGE,.109)
    hub(.397,.46,.107,DARK)
    for s in (-1,1):
        g.box([s*.11,.232,AXIS],[.067,.243,.138],GUNMETAL)
        g.box([s*.141,.232,AXIS+.027],[.008,.21,.044],EDGE)
        g.box([s*.14,.26,AXIS-.036],[.011,.155,.016],SHINE)
    g.box([0,.225,AXIS-.117],[.151,.204,.063],GUNMETAL)
    g.box([0,.225,AXIS-.151],[.146,.194,.02],DARK)
    # Single lifting handle shared across the class.
    g.tube(SUPPORT,.022,.191,GUNMETAL)
    for s in (-1,1):
        y=SUPPORT[1]+.088*s
        rail(g,[SUPPORT[0],y,SUPPORT[2]],[-.062,y,AXIS+.098],.014,DARK)
    # A broken highlight across a darker gap reads as several tubes
    # at game resolution. No per-item decorations.
    hub(.428,LENGTH-.041,.029,DARK)
    for j in range(6):
        a=np.pi*j/3
        x=.067*np.sin(a);z=AXIS+.067*np.cos(a)
        g.tube([x,(LENGTH+.405)/2,z],.023,LENGTH-.405,EDGE if j%2==0 else GUNMETAL,14)
        g.tube([x,LENGTH-.027,z],.025,.054,EDGE,14)
        g.tube([x,LENGTH,z],.017,.002,DARK,14)
    for y in (.638,.948):
        hub(y-.035,y+.037,.103,GUNMETAL)
        hub(y-.019,y+.016,.107,EDGE)
        hub(y-.011,y-.002,.108,SHINE)
    return g.mesh()


def equipped(q):
    name,centre,R=q.prop
    if name!='minigun' or np.linalg.norm(R.T @ R-np.eye(3))>1e-5 or np.linalg.det(R)<.99999:
        raise ValueError('Invalid rotary attachment')
    v,f,c=model()
    return v @ R.T+centre,f,c
