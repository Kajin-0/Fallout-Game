"""Production order and accounting. First prove the yard on the intended art.
Then render the base, contact routes and additional sizes. One job at a time.
Every frame is a whole rig evaluation in the same scene. No mirrored cells.
"""
from plan import *
from datetime import datetime,timezone
def orders():
    used=set();out={}
    def add(name,items):
        group=[]
        for c in items:
            if c['key'] in used:continue
            used.add(c['key']);group.append(c)
        out[name]=group
    add('yard',route(10)+[clip('walk',1,1,i,148,10) for i in (0,1)]+[clip('walk',1,2,1,148,10)])
    add('base',entries()+straight(148,10)+straight(214,10)+[clip('stop',d,d,i,dt=10) for d in range(6) for i in [0,1]])
    add('profile',[clip('walk',1,2,i,148,10) for i in (0,1)]+[clip('walk',4,5,i,148,10) for i in (0,1)]+
       [clip('walk',d,e,i,148,10) for d,e in [(2,0),(0,1),(1,3),(2,5),(5,2),(4,1),(1,4),(3,4),(4,3),(4,0),(1,0),(0,3)] for i in (0,1)]+
       [clip('start',d,e,0,148,10) for d,e in [(2,0),(1,3),(3,3),(2,4),(2,1),(4,1),(4,4)]])
    for h in (148,214,96):
        add('turn'+str(h),core(h))
        add('start'+str(h),[clip('start',a,b,0,h,10) for a in range(6) for b in range(6)])
    assert len(used)==342
    from recover import resumption
    add('recover',sum([resumption(h) for h in [214,148,96]],[]))
    assert len(used)==558
    return out
def prepare(folder,samples):
    folder.mkdir(exist_ok=True,parents=True)
    for k,items in orders().items():
        save(folder/(k+'.json'),dict(clips=items,samples=samples,denoise=True))
        print(k,len(items),2*sum(len(i['times']) if 'times' in i else 1 if i['mode']=='idle' else 32 for i in items))
if __name__=='__main__':prepare(Path(sys.argv[1]),int(sys.argv[2]) if len(sys.argv)>2 else 14)
