"""Bring both palms together at pickup, then carry the grasp as
the knees extend. The contact event stays at step 4 of 9.
"""
from controls22 import update,clampWrist
from motion22 import *
from seat22 import uncurl

PARAMS={
    3:(-9.,102,682,233,.32,.266,0,3,-8.,-13),
    4:(-7.,104,706,174,.32,.266,9,-7,-8.,-8),
    5:(-6.,118,555,511,.45,.266,6,16,-8.,-5)}
def receive(q,x,params):
    from registration22 import orbit
    pitch,width,y,z,opening,reach,spinL,spinR,move,turn=params
    orbit(q,x,9,turn)
    before=x.p.copy()
    uncurl(q,x,pitch)
    for j,s in [(5,1),(9,-1)]:
        h=hands.size(q.name)
        wrist=[s*width*h+move,y+s*5.,z+(h-1)*130+(-5 if s==1 else 6)]
        aim=hands.frame(np.array([-s*opening,reach,-1.]),np.array([1.,.22*s,.08*s]))
        update(q,x,j,np.array(wrist)*q.scale*.001,before[j+1]-before[j],aim,
            'loose' if x.i in (4,5) else 'open',spin=spinR if j==5 else spinL)
def collect(q,b):
    for i,params in PARAMS.items():receive(q,b['classic/interact'][i],params)
    from registration22 import offset_arm
    for i,t in ((2,.61),(6,.92),(7,.15)):
        x=b['classic/interact'][i]
        for j,delta in [(5,[-.117,.099,.041]),(9,[.087,.063,.058])]:
            offset_arm(q,x,j,np.array(delta)*t,steer=.66)
    for i in (2,6):
        x=b['classic/interact'][i]
        for j in (5,9):
            aim=np.array([.96 if j==5 else -.96, -.18 if i==2 else -.48,0.])
            update(q,x,j,x.p[j+2],aim)
            clampWrist(x,j,25)
    return b
