"""Fit glove and arm reach to a separate, rigid weapon.
Follow the authored distance along each rail. A larger gauntlet changes
the wrist origin. It cannot change prop dimensions or finger targets.
"""
from controls22 import *
from curves22 import handoff

def fit(q,x,source='Vault'):
    if x.prop is None:return
    p,D=frame(x)
    held={}
    for j in (5,9):
        if not handoff(q,x,x,j):continue
        A=x.palm(source,j)
        grip=x.socket(source,j)
        new=grip-A@hands.spec(q.name,1 if j==5 else -1,x.kinds[int(j==9)])[1]
        held[j]=(A,new,grip)
    shift=np.zeros(3)
    for _ in range(5):
        for j,(A,point,grip) in held.items():
            ray=point+shift-x.p[j]
            excess=mag(ray)-sum(q.L[j:j+2])+.000011
            if excess>0:shift-=unit(ray)*excess
    p+=shift
    for name in ('grip','muzzle','tip','butt','mount','support'):
        if name in x.points:x.points[name]+=shift
    for j,(A,point,grip)in held.items():
        pole=x.p[j+1]-x.p[j]
        if x.k.startswith('pistol/') and q.name in ('Leather','Combat','T51b'):
            # A larger glove changes the reaching axis. Near full
            # extension, projecting the old upper arm directly onto the
            # new circle can put the elbow on its opposite side.
            old=unit(x.p[j+2]-x.p[j])
            pole=align(old,point+shift-x.p[j])@hands.plane(pole,old)
        error=update(q,x,j,point+shift,pole,A)
        assert error<.00001,(x.label,j,error)
        if j==9:x.points['mount']=x.socket(q.name,j)
        assert mag(x.socket(q.name,j)-grip-shift)<.00001
def seat(q,b):
    for x in ordered(b):fit(q,x)
    return b
