"""Select extrema for an evaluated-geometry audit, before compression."""
from common import *
import joints, gait as G, numpy as np, itertools
from plan import clip,route
def risk(cfg):
    # Keep the least separated feet, shin and knees per size × mode × turn.
    # Sample all 10 ms placements. Check BVHs at these exact minima.
    cases={};report=[]
    for h in (96,148,214):
        for m in ('walk','start','stop'):
            rows={}
            if m=='stop' and h!=148:continue
            for a,b,i in itertools.product(range(6),range(6),range(2)):
                if m=='start' and i==1 or m=='stop' and a!=b:continue
                item=clip(m,a,b,i,h,10)
                qs=G.track(cfg,a,b,i,h,m)
                sub=(b-a+3)%6-3
                for k,q in enumerate(qs[:-1]):
                    for j,val in enumerate(joints.warn(cfg,q,i)[:3]):
                        key=(sub,j)
                        if key not in rows or rows[key][0]>val:
                            rows[key]=[float(val),item,k]
            for (sub,j),(val,item,k) in rows.items():
                tag=item['key']+'@'+str(k*10)
                report.append(dict(turn=sub,test=('knee','tibia','boot')[j],m=val,step=tag))
                cases[tag]=dict(item=item,t=k*10)
    for a,b,m,t in [(2,0,'start',80),(2,0,'start',100),(2,0,'start',160),(0,1,'walk',140),(0,1,'walk',180),(1,3,'start',160),(3,3,'stop',200),(2,2,'idle',0)]:
        item=clip(m,a,b,1 if m=='walk' else 0,214,10)
        cases[item['key']+'@'+str(t)]=dict(item=item,t=t)
    # Cover every unique time on the real 214 px yard route and all
    # previously suspect inside steps through lift, crossover and clearance.
    for item in route(10)+[clip('start',a,b,0,h,10) for h,a,b in
      [(148,2,0),(214,2,0),(214,3,1),(214,2,1),(148,3,1)]]:
        for t in ([0] if item['mode']=='idle' else range(0,320,10)):
            cases[item['key']+'@'+str(t)]=dict(item=item,t=t)
    return dict(probes=report,cases=cases)
if __name__=='__main__':save(Path(sys.argv[2]),risk(read(sys.argv[1])))
