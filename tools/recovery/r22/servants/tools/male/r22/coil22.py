"""Select one continuous branch for the radius as the hand goes over
the shoulder. Free fingers can turn, a loaded hand turns with its prop.
"""
from arcs22 import *
from controls22 import grasp,frame

def roll(q,x,j,a,b,c=None):
    axial(x,j,a-dial(q,x,j))
    axial(x,j+1,b-dial(q,x,j+1))
    if c is None:return
    u=up(x,j+1)
    current=phase(project(x,j+1),align(axis(x,j),u)@x.d[j+2,:,0],u)
    x.d[j+2]=about(axis(x,j),c-current)@x.d[j+2]

def grip(q,x,az,el,spin):
    p,D=frame(x)
    P=about(D[:,1],az)@x.palm(q.name,5)
    err=grasp(q,x,5,x.socket(q.name,5),P,x.kinds[0],x.p[6]-x.p[5],spin=el)
    assert err<.00001
    if spin:
        v=x.p[7]
        R=about(up(x,6),spin)
        x.d[7]=R@x.d[7]
        p[:]=v+R@(p-v)
        D[:]=R@D
        x.points['tip']=p+D@[0,length['spear'],bore['spear']]

def coil(q,b):
    # The open hand passes the ear, takes the staff behind the shoulder,
    # rolls the shaft overhead then lowers it beside the thigh.
    draw=b['spear/Equip']
    roll(q,draw[1],5,24,27,10)
    roll(q,draw[2],5,65,43,17)
    for i,az,el,spin,a,r in [
        (3,44,-8,-28,77,58),(4,19,0,-12,73,64),
        (5,0,0,-20,68,67),(6,0,0,-21,59,69)]:
        grip(q,draw[i],az,el,spin)
        roll(q,draw[i],5,a,r)
    throw=b['spear/Throw']
    grip(q,throw[4],39,20,0)
    roll(q,throw[4],5,-14,-48)
    for x,target in zip(throw[5:8],[(-16,-48,-7),(-6,-18,-3),(-5,0,0)]):
        roll(q,x,5,*target)
    for x,target in zip(b['body/Back'][1:8],[
        (30,14,-3),(47,4,1),(28,-21,-6),(14,-43,-12),
        (-2,-58,-14),(-11,-58,-17),(-13,-52,-22)]):
        roll(q,x,9,*target)
