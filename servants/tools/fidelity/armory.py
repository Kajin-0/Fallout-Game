"""Rigid props for existing inventories, in metres, +Y points out of the fist."""
from functools import lru_cache

import numpy as np
from props import Geometry, rot

STEEL = (103, 103, 97, 73)
EDGE = (179, 178, 160, 87)
BLACK = (32, 31, 29, 24)
PARKER = (54, 54, 52, 43)
RUST = (121, 62, 35, 31)


def plate(g, contour, width, side, rim):
    """Closed convex plate in the local YZ plane."""
    a = [[-width/2, y, z] for y, z in contour]
    b = [[width/2, y, z] for y, z in contour]
    g.face(a, side)
    g.face(b[::-1], side)
    for i in range(len(a)):
        g.face([a[i-1], a[i], b[i], b[i-1]], rim)


@lru_cache(None)
def ripper():
    """Saw, return chain and drive block matched to the inventory illustration.

    Keep the verified knife tang, hand clearance, grip axis and end markers.
    The tooth row is actual geometry, including the far face of the blade.
    """
    g = Geometry()
    g.tube([0, -.005, 0], .018, .147, BLACK, 14)
    for j in range(6):
        g.tube([0, -.059+.019*j, 0], .0185, .010, PARKER, 14)
    g.tube([0, -.076, 0], .021, .012, STEEL, 14)
    plate(g, [(.054,-.046),(.098,-.047),(.123,-.029),(.122,.035),
              (.103,.049),(.067,.049),(.054,.027)], .047, PARKER, BLACK)
    g.box([0,.086,.047],[.032,.047,.008],STEEL)
    profile=[(.107,-.034),(.258,-.029),(.291,-.018),(.312,-.004),
             (.325,.013),(.299,.023),(.108,.034)]
    plate(g, profile, .014, PARKER, EDGE)
    g.box([0,.193,.031],[.010,.165,.006],BLACK,rot(-3))
    for i in range(10):
        y=.126+.016*i
        z=-.033+.00053*i
        g.box([0,y,z],[.014,.016,.007],BLACK)
        plate(g,[(y-.006,z),(y+.005,z-.014),(y+.008,z)],.011,STEEL,EDGE)
        g.box([0,y,.034-.00085*i],[.012,.010,.004],STEEL)
    for y,z,r in [(.079,.019,.0075),(.089,-.024,.006),(.135,.009,.005),
                  (.22,-.004,.004),(.283,.005,.005),(.305,.011,.004)]:
        width=.047 if y<.11 else .014
        for s in (-1,1):
            for x,size,c in [(.001,r*1.34,BLACK),(.0028,r,EDGE),(.004,r*.48,RUST)]:
                g.tube([s*(width/2+x),y,z],size,.002,c,8,turn=rot(z=90))
    return g.mesh()


def blade(q):
    name, center, axes = q.prop
    if name!='knife' or np.max(abs(axes.T@axes-np.eye(3)))>1e-5 or np.linalg.det(axes)<.99998:
        raise ValueError('Invalid attachment')
    v,f,c = ripper()
    return v@axes.T+center,f,c
