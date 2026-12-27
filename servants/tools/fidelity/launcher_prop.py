"""Shoulder prop for the original 103–110 strips. Local +Y is forward."""
from functools import lru_cache
import numpy as np
from props import Geometry,rot

# Colour groups of the existing item portrait. The rear bell and narrow
# forward rim are resolved by the two unobscured side views of the carry.
OLIVE=(81,88,57,39)
SAGE=(112,114,83,57)
LIP=(169,166,143,79)
BAND=(187,138,35,34)
BLACK=(21,21,18,23)
SHADE=(50,52,42,44)
RIM=(88,85,76,71)
BACK=-.495
FRONT=.598


@lru_cache(None)
def model():
    g=Geometry()
    def section(a,b,r,color,end=None,z=0.):
        g.tube([0,(a+b)/2,z],r,b-a,color,20,end)
    section(-.405,.566,.074,OLIVE)
    section(-.495,-.473,.131,RIM)
    section(-.486,-.459,.137,SAGE,.135)
    section(-.46,-.357,.134,OLIVE,.068)
    section(-.497,-.494,.114,BLACK)
    section(-.371,-.326,.081,SHADE,.077)
    section(-.28,-.245,.078,RIM)
    for y in (-.231,-.143,-.026,.07,.117,.296,.364,.465):
        section(y,y+.014,.079,LIP if y in (-.143,.07,.465) else RIM)
    section(-.134,-.03,.077,SHADE)
    section(.008,.066,.076,BAND)
    section(.398,.52,.075,SAGE,.066)
    section(.521,.588,.079,SHADE,.069)
    section(.573,FRONT,.079,LIP,.075)
    section(.596,.599,.063,BLACK)
    g.box([0,.09,.079],[.052,.194,.028],SHADE)
    g.box([0,.10,.098],[.045,.145,.024],RIM)
    section(-.051,.174,.028,SHADE,z=.133)
    section(-.04,.002,.035,RIM,z=.133)
    section(.126,.168,.033,SAGE,z=.133)
    section(.166,.201,.035,SHADE,.038,.133)
    section(.2,.203,.029,BLACK,z=.133)
    for s in (-1,1):
        for y in (-.224,.122,.397):
            g.tube([s*.076,y,.006],.011,.008,LIP,8,turn=rot(z=90))
    return g.mesh()


def equipped(q):
    name,center,axes=q.prop
    if name!='rocketLauncher' or np.max(abs(axes.T @ axes-np.eye(3)))>1e-5 or np.linalg.det(axes)<.99998:
        raise ValueError('Invalid shoulder attachment')
    v,f,c=model()
    return v @ axes.T+center,f,c
