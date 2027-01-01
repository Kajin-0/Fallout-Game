"""W05 R02. Rear grip and the single elevated diagonal crossbar."""
import numpy as np
from shared_rifle import mesh, place

LENGTH = 1.129795
AXIS = .09768
REAR = .08
SUPPORT = (0., .432415, .28976)
GRIP = (0., -.012, -.032)


def rail(g,start,end,r,mat):
    v=np.subtract(end,start)
    n=np.linalg.norm(v)
    y=v/n
    x=np.cross(y,[1.,0.,0.])
    x/=np.linalg.norm(x)
    g.tube(np.add(start,end)/2,r,n+r*.7,mat,12,turn=np.array([np.cross(y,x),y,x]).T)


def model():
    return mesh("heavy")


def equipped(q):
    return place(q, "heavy")
