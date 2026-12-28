"""Probe wrist/thigh clearance during the turn from the keeper to the scorpion.
Opposite views are the same leg geometry rotated 180 degrees. Audit one of
each pair for every actor size, then check both as shaded plates.
"""
from plan import *
def scheduled(around=False):
    cases={}
    for mode,i in [('walk',0),('walk',1),('start',0)]:
        for sign in (2,3,-2,1,-1):
            for h in (96,148,214):
                for b in (0,1,2):
                    a=(b-sign*(1-2*i))%6
                    item=clip(mode,a,b,i,h,10)
                    times=[30,50,70,90,110,130,170] if sign in (2,3) else [40,70,100,140]
                    if around:
                        if mode!='start' or sign not in (2,3):continue
                        times=range(0,200,10)
                    for t in times:cases[item['key']+'@'+str(t)]=dict(item=item,t=t)
    return dict(cases=cases,hands=True)
def scene():
    return dict(clips=[clip('start',a,b,0,214,10,[40,60,80]) for a,b in [(4,0),(1,3),(3,5)]],samples=8,denoise=True)
if __name__=='__main__':
    dest=Path(sys.argv[1])
    save(dest/'hands.json',scheduled())
    save(dest/'hands-detail.json',scheduled(True))
    save(dest/'hand-probe.json',scene())
