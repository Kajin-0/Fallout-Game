from common import *
import itertools
def clip(mode,inc,out,i,h=148,dt=20,times=None,looks=None):
    if mode in ('idle','stop'):h=148
    key=dict(walk='w',idle='i',stop='e',start='s',resume='r')[mode]+f'{h:03}{inc}{out}{i}'
    d=dict(key=key,mode=mode,inc=inc,out=out,side=i,height=h,dt=dt)
    if times is not None:d['times']=list(times)
    if looks is not None:d['looks']=looks
    return d
def entries():
    return [clip('idle',d,d,0) for d in range(6)]
def straight(h,dt=20):
    return [clip('walk',d,d,i,h,dt) for d in range(6) for i in (0,1)]
def demo(h=214,dt=20):
    return entries()+straight(h,dt)+[clip(m,a,b,i,h,dt) for m,a,b,i in [('start',2,0,0),('walk',0,1,1),('stop',1,1,0),
      ('start',1,3,0),('stop',3,3,0),('start',3,3,0),('stop',3,3,1)]]
def targets():
    return entries()+[clip('walk',d,d,i,148,80,looks=['armor']) for d in [1,2,5,4,0,3] for i in (0,1)]
def core(h,dt=10):
    return [clip('walk',a,b,i,h,dt) for a,b,i in itertools.product(range(6),range(6),range(2))]
def experiment(name):
    if name=='preview':return dict(clips=demo(214,40),samples=8,percent=100,denoise=True)
    if name=='targets':return dict(clips=targets(),mask=True,percent=100)
    if name=='trial':return dict(clips=[clip('walk',4,4,0,148,80),clip('idle',2,2,0),clip('idle',0,0,0)],samples=12,denoise=True)
    if name=='audit':
        return dict(clips=entries()+[clip('stop',d,d,i,dt=10) for d in range(6) for i in range(2)]+sum(
            [core(h)+[clip('start',a,b,0,h,10) for a in range(6) for b in range(6)] for h in [148,214,96]],[]),
            looks=['armor'],skipImages=True)
    raise ValueError(name)
if __name__=='__main__':save(Path(sys.argv[2]),experiment(sys.argv[1]))

def route(dt=20):
    # Only steps that occur in the actual Pump 07 encounter.
    keys=set(('i148220','i148110','i148330','s214200','w214000','w214001','w214011','e148110','s214130','w214331','e148330','s214330','e148331'))
    return [clip for clip in demo(214,dt) if clip['key'] in keys]
