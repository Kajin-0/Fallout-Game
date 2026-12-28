"""Draw back the throwing arm in a low arc at the hip. The free
hand reaches forward against the cocked spear then follows through.
"""
from controls22 import *
from balance22 import about,up
def follow(q,x,target,hint):
    v=up(x,10)
    update(q,x,9,np.array(target)*.001,hint)
    x.d[11]=align(v,up(x,10))@x.d[11]
    clampWrist(x,9,24)
def move(q,x,delta,spin):
    old=x.p[7].copy()
    update(q,x,5,old+.001*np.array(delta),x.p[6]-x.p[5],spin=spin)
    d=x.p[7]-old
    x.prop[:3]+=d
    for name in list(x.points):x.points[name]+=d
def thrust(q,b):
    for clip in ('Thrust','Near','Low'):
        seq=b['spear/'+clip]
        for i,target,pole in [
            (1,[-346,349,1080],[-.62,-.22,-.47]),
            (2,[-366,590,1190],[-.64,.13,-.11]),
            (3,[-458,-120,1084],[-.43,-.94,.22]),
            (4,[-589,-41,898],[-.45,-.9,-.06]),
            (5,[-417,133,840],[-.57,-.85,-.69]),
            (6,[-389,219,1011],[-.56,-.68,-.57]),
            (7,[-366,288,996],[-.48,-.54,-.76])]:
            follow(q,seq[i],target,pole)
        for i,delta,spin in [(1,[63,8,0],5),(2,[63,23,38],7),(4,[25,14,15],-5),
                               (5,[72,77,-52],18),(6,[64,17,-1],10),(7,[27,0,0],9)]:
            move(q,seq[i],delta,spin)
    return b
