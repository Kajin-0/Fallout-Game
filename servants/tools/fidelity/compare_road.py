"""Compare the clock, costs, positions, poses and cues of a freight patrol exchange."""
import argparse
import json
from pathlib import Path
from math import sin


def pair(a,b):
    case=(b['scenario'],b['d'],b['hz'])
    for k in set(a)|set(b):
        if k!='poses':
            assert a[k]==b[k],(case,k)
    states=b['states']
    assert states and len(states)==len(b['poses'])==len(a['poses'])
    hits=[]
    receiver=0
    for tick,(old,new) in enumerate(zip(a['poses'],b['poses'],strict=True)):
        assert len(old)==len(new) and old[0] and new[0]
        assert old[1:]==new[1:] or all(x[1:]==y[1:] for x,y in zip(old[1:],new[1:],strict=True))
        if old[1:]!=new[1:]:
            receiver+=1
        x,y=old[0],new[0]
        t=states[tick]
        assert x[1]==y[1] and x[3:]==y[3:],(case,tick,x,y)
        if x[2]!=y[2]:
            # F04 shakes the unreactive equipped sprite. The installed
            # guard uses one integer ground pivot for body and shadow.
            assert t[22]>0 and x[0].startswith(('spear/','huntingRifle/'))
            assert abs(x[2]-t[17]-4*sin(55*t[22]))<1e-6,(case,tick,t[22],x,y)
            assert y[2]==round(t[17])
        if '/React:' in str(y[0]) and t[6]=='bexFire':
            assert t[22]>0 and t[16]>0 and not t[23]
            hits.append(tick)
    labels=[v[0][0] for i,v in enumerate(b['poses']) if i==0 or v[0][0]!=b['poses'][i-1][0][0]]
    strike=[v for v in b['cues'] if v[1]=='spearThrust']
    if b['scenario'] in ('contact','miss','down','far'):
        assert len(strike)==1
        n=strike[0][0]
        assert a['poses'][n][0][0]=='spear/Ready:0'
        tip=b['poses'][n][0][0]
        assert tip in ('spear/Thrust:3','spear/Near:3','spear/Low:3')
        prefix=tip[:-1]
        assert [v for v in labels if str(v).startswith(prefix)]==[prefix+str(i) for i in range(3,9)]
    changed=[t[0] for t in states if t[6]=='bexFire' and t[22]>0 and t[16]>0 and not t[23]]
    if changed:
        assert hits and hits[0]==changed[0]
    return dict(case=case,frames=len(states),actor=b['actor'],payment=states[0][3],strikes=strike,
                poses=labels,reaction_ticks=len(hits),receiver_ticks=receiver,cues=len(b['cues']))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for key in ('control','subject','output'):
        p.add_argument(key,type=Path)
    args=p.parse_args()
    first,second=(json.loads((d/'road.json').read_bytes()) for d in (args.control,args.subject))
    details=[pair(a,b) for a,b in zip(first,second,strict=True)]
    assert details
    report=dict(matched=len(details),ticks=sum(r['frames'] for r in details),encounters=details)
    with args.output.open('x') as f:
        json.dump(report,f,indent=1)
        f.write('\n')
    print(report['matched'],'pairs',report['ticks'],'ticks')
