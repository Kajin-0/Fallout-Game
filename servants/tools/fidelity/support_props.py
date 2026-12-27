"""Inventory silhouette studies for the classic waist-level carry.

The shared motion uses the actor's dominant grip as origin, with the
secondary wrist above the guard for the flamer and below for the M60.
All contacts and landmarks are in the same scene units as the rig.
"""
from functools import lru_cache
import numpy as np
from props import Geometry,rot
from armory import plate

STEEL=(107,111,112,63)
LIP=(174,171,159,76)
BLACK=(32,33,34,31)
SLATE=(64,68,66,50)
LEAD=(83,82,73,52)
COPPER=(164,100,58,48)
HOSE=(202,103,48,36)
RUST=(122,73,46,41)
BASE={'flamer':(.847,.053,.039),'m60':(.893,.283,.126)}
FRONT={'flamer':(-.055,.303,.219),'m60':(0.,.343,.088)}


def pipe(g,chain,r,col):
    for a,b in zip(chain,chain[1:]):
        a,b=np.array(a),np.array(b)
        axis=b-a
        cross=np.cross(axis,[1.,0.,0.])
        if np.linalg.norm(cross)<.00001:cross=np.cross(axis,[0.,0.,1.])
        cross/=np.linalg.norm(cross)
        y=axis/np.linalg.norm(axis)
        frame=np.array([np.cross(y,cross),y,cross]).T
        g.tube((a+b)/2,r,np.linalg.norm(axis)+r*.7,col,10,turn=frame)


@lru_cache(None)
def model(name):
    length,back,z=BASE[name]
    g=Geometry()
    def drum(start,end,r,mat,shift=0,r2=None):
        g.tube([0,(start+end)*.5,z+shift],r,end-start,mat,16,r2=r2)
    g.box([0,0,0],[.044,.062,.164],BLACK,rot(-17))
    g.box([0,-.021,-.068],[.047,.065,.023],LEAD,rot(-17))
    if name=='flamer':
        # Original item palette, rust-coloured cable, square front shroud,
        # transverse bridge and cylindrical side tank.
        g.box([0,.212,z],[.124,.238,.138],SLATE)
        g.box([0,.214,z+.038],[.142,.197,.072],RUST)
        g.box([0,.206,z-.057],[.135,.196,.049],STEEL)
        g.box([0,.156,z-.085],[.121,.177,.026],BLACK)
        for s in (-1,1):
            g.box([s*.073,.205,z+.019],[.013,.161,.099],LEAD)
            for i in range(5):
                g.box([s*.082,.152+.026*i,z+.017],[.009,.012,.068],BLACK,rot(-9))
            g.tube([s*.052,.166,z+.079],.03,.177,COPPER,16)
            for y in (.091,.223):
                g.tube([s*.052,y,z+.079],.035,.018,LIP,16)
            pipe(g,[(s*.071,.124,z-.022),(s*.062,.067,z-.024),
                    (s*.029,.053,z+.005),(s*.039,.055,z+.078),
                    (s*.056,.115,z+.08)],.012,HOSE if s<0 else COPPER)
        g.tube(FRONT[name],.024,.213,BLACK,16)
        for j in (-1,1):
            y=.303+j*.101
            g.tube([-.055,y,.219],.027,.018,LIP,16)
            pipe(g,[[-.055,y,.219],[-.018,y,.185],[0.,y,.092]],.013,SLATE)
        drum(.274,.437,.064,STEEL)
        drum(.386,.444,.066,COPPER)
        drum(.41,.772,.034,SLATE)
        drum(.521,.707,.028,LIP,.027)
        pipe(g,[[.042,.36,z+.014],[.052,.421,z-.017],[.038,.45,z-.05],
                [.041,.571,z-.058],[.041,.623,z+.038],[.028,.748,z+.042]],.009,HOSE)
        g.box([0,.757,z],[.102,.169,.097],LEAD)
        g.box([0,length-.01,z],[.113,.022,.105],COPPER)
        g.box([0,length+.001,z],[.096,.004,.081],BLACK)
        for side in (-1,1):
            for i in range(4):
                g.box([side*.052,.694+.038*i,z],[.007,.018,.069],BLACK)
            g.box([side*.057,.761,z+.046],[.009,.15,.011],LIP)
    else:
        # The inventory stock has a slender steel tang and a flared
        # wooden heel. Preserve the hand space below the tang.
        wood=(89,60,44,36)
        plate(g,[(-.19,z-.012),(-.19,z+.048),(-.026,z+.037),
                 (-.021,z-.015)],.041,SLATE,LEAD)
        plate(g,[(-back,z-.064),(-back,z+.06),(-.209,z+.045),
                 (-.13,z+.047),(-.13,z-.011),(-.186,z-.023)],
              .044,wood,(110,81,58,42))
        g.box([0,-back,z],[.05,.016,.128],BLACK)
        g.box([0,.109,z+.011],[.085,.254,.108],SLATE)
        g.box([0,.086,z+.059],[.102,.25,.031],STEEL)
        g.box([0,.17,z-.101],[.129,.124,.117],LEAD)
        g.box([0,.17,z-.154],[.13,.125,.017],BLACK)
        g.box([0,.365,z-.008],[.076,.27,.073],RUST)
        for i in range(11):
            g.box([0,.24+i*.024,z-.006],[.078,.013,.08],BLACK)
        for side in (-1,1):
            g.box([side*.055,.088,z],[.013,.12,.056],LEAD)
            for y in (-.013,.083,.164):
                g.tube([side*.062,y,z+.019],.012,.011,LIP,8,turn=rot(z=90))
            # Both bipod legs fold forward of the support hand.
            pipe(g,[(side*.028,.752,z),(side*.046,.697,z-.045),
                    (side*.048,.489,z-.067)],.013,SLATE)
            g.box([side*.048,.489,z-.067],[.039,.044,.021],STEEL)
        drum(.19,.598,.023,STEEL,.034)
        drum(.5,.887,.023,BLACK)
        drum(.552,.648,.031,LEAD)
        drum(.829,length,.033,STEEL,r2=.028)
        drum(length-.002,length+.001,.018,BLACK)
        g.box([0,.705,z+.031],[.015,.036,.058],BLACK)
    return g.mesh()


def equipped(q):
    name,center,axes=q.prop
    if name not in BASE or np.max(abs(axes.T @ axes-np.eye(3)))>1e-5 or np.linalg.det(axes)<.99998:
        raise ValueError('Invalid attachment')
    v,f,c=model(name)
    return v @ axes.T+center,f,c
