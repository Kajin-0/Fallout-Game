"""Common view rig. Angles and world origin never vary by heading."""
from rig import *
from functools import lru_cache
@lru_cache(None)
def basis(deg):
 if deg==22.5:return cams,project
 a=radians(deg)
 return A([[sin(u)*cos(a),cos(u)*cos(a),sin(a)] for u in angles],'f'),A([[[-cos(u),sin(u),0],[sin(a)*sin(u),sin(a)*cos(u),-cos(a)]] for u in angles])
def projection(row):return basis(row.get('elevation',22.5))[1]
# One smooth transition per support change, constant throughout each hold.
def elevation(q):
 if hasattr(q,'override'):return q.override
 if not q.tag.startswith('body/'):return 22.5
 t=q.tag[5:];k=t.rstrip('0123456789');i=int(t[len(k):])
 start,end={'Back':(0,4),'Forward':(0,3),'Prone':(-1,0),'Pool':(-1,0),'Supine':(-1,0),'RiseChest':(8,3),'RiseBack':(10,5),'Chest':(8,12),'Chunk':(11,17)}.get(k,(0,1))
 u=max(0.,min(1.,(i-start)/(end-start))) if k not in ['Climb','LadderIn','LadderOut'] else 0.
 return round(22.5+5.5*u*u*(3-2*u),5)
def flight(q):
 return {'body/Chest10':.364,'body/Chest11':.165}.get(q.tag,0)*q.scale
