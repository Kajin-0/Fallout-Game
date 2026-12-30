"""Refit the existing grips to a replacement surface at a fixed attachment.

No retargeting. Keep the original hand shape, wrist basis, arm lengths,
pole plane, shoulder pivot and all non-arm matrices. Search only along
local contact normals and nearby diagonals. Never relocate cues or the prop.
"""
import numpy as np
from rig import align, hands, unit


def place(m,j,target):
    a,b,c=m[j:j+3,:3,3]
    upper,lower=np.linalg.norm(b-a),np.linalg.norm(c-b)
    d=np.clip(np.linalg.norm(target-a),abs(upper-lower)+.0001,upper+lower-.0001)
    axis=unit(target-a)
    reach=(upper**2-lower**2+d**2)/(2*d)
    pole=unit((b-a)-axis*((b-a)@axis))
    elbow=a+axis*reach+pole*np.sqrt(max(0.,upper**2-reach**2))
    return elbow,a+d*axis


def translate(m,j,elbow,wrist):
    a,b,c=m[j:j+3,:3,3].copy()
    for i,p,q in ((j,b-a,elbow-a),(j+1,c-b,wrist-elbow)):
        m[i,:3,:3]=align(p,q)@m[i,:3,:3]
    m[j+1:j+3,:3,3]=elbow,wrist


def fit(q,m,j,intersects):
    _,o,F=q.prop
    v,t,_,_=hands.posed(q,j)
    tri=((v-o)@F)[t]
    wrist=m[j+2,:3,3]
    shape=q.shapes[j]
    start=int(intersects(tri).sum())
    hold=shape.rstrip('+-')
    # Leave releases alone. Find the near side of the first occupied
    # interval on approach, or the first clear sample on withdrawal.
    if not start and hold not in ('over','stock','trigger','under','catch'):
        return 0.
    s=1 if j==5 else -1
    down=1 if hold in ('over','catch','comb','slide','action') else -1
    rays=[(0,0,down),(.5*s,0,down),(-.5*s,0,down),
          (0,.65,down),(0,-.65,down),(s,0,.25*down),(s,0,0)]
    if not start:
        rays=[(0,0,-down),(-.5*s,0,-down),(-s,0,0),(0,.7,-down),(0,-.7,-down)]
    best=None
    for rank,ray in enumerate(rays):
        direction=F@unit(np.array(ray))
        def sample(dt):
            e,w=place(m,j,wrist+dt*direction)
            shift=(w-wrist)@F
            return int(intersects(tri+shift).sum()),e,w
        lo=0.
        for step in range(1,19 if start else 11):
            hi=step*.005
            n,e,w=sample(hi)
            if bool(n)==bool(start):
                lo=hi
                continue
            for _ in range(4):
                mid=(lo+hi)/2
                if bool(sample(mid)[0])==bool(start):lo=mid
                else:hi=mid
            n,e,w=sample(hi+.0005 if start else max(0.,lo-.0005))
            if n:break
            score=np.linalg.norm(w-wrist)+.28*np.linalg.norm(e-m[j+1,:3,3])+.002*rank
            if best is None or score<best[0]:best=(score,e,w)
            break
        if best and best[0]<.002*(rank+1):break
    if not best:return 0.
    _,e,w=best
    length=float(np.linalg.norm(w-wrist))
    if length>.0001:translate(m,j,e,w)
    return length


def refit(q,key,take,intersects=None):
    """Yield fitted matrices with the incoming metadata and cue points.

    A cached acceleration structure can be supplied for batch jobs. As with
    surface.crossings, the callback returns one boolean per hand triangle.
    Unreachable contacts require explicit inspection by the bake operator.
    """
    if not key.startswith('huntingRifle/'):
        raise ValueError('Expected a shared rifle action')
    if intersects is None:
        from props import model
        from surface import crossings
        vertices,faces,_=model('huntingRifle')
        surface=vertices[faces]
        def intersects(tri):
            return crossings(tri,surface)>=0
    for i,(original,row) in enumerate(take):
        m=original.astype('d')
        q.restore(key,i,m,row)
        if q.prop is not None:
            for j in (5,9):
                fit(q,m,j,intersects)
            q.restore(key,i,m,row)
            _,o,F=q.prop
            for j in (5,9):
                v,t,_,_=hands.posed(q,j)
                if intersects(((v-o)@F)[t]).any():
                    raise ValueError((q.name,key,i,j,'Unresolved hand crossing'))
        yield m,row
