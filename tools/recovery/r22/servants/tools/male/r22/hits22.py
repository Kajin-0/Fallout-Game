"""Measure a hand-local impact marker on the actual held punch frame."""
from library22 import *
from produce22 import world
from clock22 import clock

def fist(n):
    q,b=load(n)
    t=max((i,k)for i,k in clock(n=='Vault') if i<=4.5)[1]
    assert t==113
    hit,=[x for x in b['classic/punch'] if runtime(n,x.k,x.i)==t]
    hit.apply(q)
    index=5
    fist,_,_,group=hands.posed(q,index)
    points=fist[np.isin(group,(1,2))]
    assert len(points)>10
    # Centre the flash on the leading arc of the index and middle
    # fingers. Use the approach axis, even for a sweeping hook.
    forward=unit(hit.p[7]-hit.p[6])
    along=(points-hit.p[7])@forward
    knuckle=points[along>=np.percentile(along,76)].mean(0)
    _,projection=basis(hit.elev)
    views=(projection@knuckle)*world(n)
    assert views.shape==(6,2)
    return np.round(views,5).tolist()

if __name__=='__main__':
    for n in sys.argv[1:]:print(n,fist(n),flush=True)
