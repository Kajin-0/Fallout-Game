"""Review-only rigid implements in metres. The tang points along local +Y."""
from functools import lru_cache
import numpy as np
from props import Geometry,rot

LENGTH={'knife':.325,'hammer':.795,'stick':.552}
REAR={'knife':.082,'hammer':.095,'stick':.065}
STEEL=(113,119,125,74)
RIM=(194,196,187,88)
DARK=(52,56,60,39)
WOOD=(157,103,50,23)
HIDE=(78,49,30,18)
BRASS=(172,127,65,54)


def bevel(g,center,size,edge):
    x,y,z=np.multiply(size,.5)-edge
    for axis in range(3):
        i,j,k=np.roll(np.eye(3),-axis,axis=0)
        a,b,c=np.roll([x,y,z],-axis)
        for sign in [-1,1]:
            start=center+sign*(a+edge)*i
            g.face([start+u*b*j+v*c*k for u,v in [(1,1),(-1,1),(-1,-1),(1,-1)]],STEEL if axis!=2 else DARK)
            for other in [-1,1]:
                end=center+sign*a*i+other*(b+edge)*j
                g.face([start+other*b*j+c*k,start+other*b*j-c*k,end-c*k,end+c*k],RIM)
    for i in (-1,1):
        for j in (-1,1):
            for k in (-1,1):
                tip=center+[x*i,y*j,z*k]
                g.face([tip+v for v in np.diag([i,j,k])*edge],STEEL)


@lru_cache(None)
def implement(name):
    g=Geometry()
    if name=='knife':
        g.tube([0,-.006,0],.018,.148,HIDE,14)
        for n in range(7):
            g.tube([0,-.065+n*.019,0],.01855,.009,(106,72,44,21),14,turn=rot(4))
        g.tube([0,-.076,0],.022,.012,STEEL,14,.020)
        g.box([0,.071,0],[.037,.015,.101],BRASS)
        # Convex spine, false edge and a flat along each face of the blade.
        for sign in (1,-1):
            sections=[(.078,.026,-.026),(.189,.027,-.029),(.245,.023,-.022),
                      (.29,.014,-.006),(.325,.007,.007)]
            last=None
            for y,top,bottom in sections:
                thick=sign*.007*min(1,(top-bottom)*22)
                row=[[0,y,top],[thick,y,top*.59],[thick,y,bottom*.37],[0,y,bottom]]
                if last:
                    for j,finish in enumerate([RIM,STEEL,(218,214,197,84)]):
                        g.face([last[j],row[j],row[j+1],last[j+1]],finish)
                last=row
    elif name=='stick':
        # Observed narrow dark staff. Keep the grip and cap disjoint
        # from the core end faces for deterministic depth tests.
        g.tube([0,.244,0],.016,.606,(105,74,51,24),14,.022)
        g.tube([0,-.058,0],.021,.014,(58,46,38,28),14,.019)
        for i in range(8):
            g.tube([0,-.044+i*.015,0],.018,.013,(62+8*(i%2),46,35,20),14)
        g.tube([0,.082,0],.018,.011,(138,100,67,33),14)
        g.tube([0,.544,0],.023,.016,(93,67,48,23),14,.019)
    elif name=='hammer':
        g.tube([0,.35,0],.019,.89,WOOD,14,.021)
        g.tube([0,-.085,0],.025,.02,DARK,14)
        for start,n in [(-.069,11),(.25,11),(.578,5)]:
            for j in range(n):
                g.tube([0,start+j*.016,0],.0205,.013,HIDE if j%3 else (113,73,38,19),14,turn=rot(-5))
        g.tube([0,.67,0],.033,.055,DARK,14,.037)
        bevel(g,np.array([0.,.739,0.]),[.109,.112,.257],.014)
        g.box([0,.739,0],[.117,.114,.088],DARK)
        for side in [-1,1]:
            g.tube([side*.059,.74,0],.016,.004,BRASS,10,turn=rot(z=90))
            g.box([0,.738,side*.106],[.11,.113,.012],DARK)
    else:
        raise ValueError(name)
    return g.mesh()


def equipment(q):
    name,p,f=q.prop
    v,t,c=implement(name)
    return v@f.T+p,t,c
