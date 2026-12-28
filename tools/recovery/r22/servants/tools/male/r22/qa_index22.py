"""Check index-finger travel on the fitted actor. The signed skin clearance
test is in survey22. Here measure distance to the actual trigger component
as distinct from the casing, grip and guard.
"""
from library22 import *
from contact22 import local
from probe22 import Surface
from pads22 import posture
import weapons22
@lru_cache(None)
def trigger(w):
    v,f,col=weapons22.model(w)
    shade=65 if w=='smg10'else 38
    x,y,z=v[f].mean(axis=1).T
    valid=(col[:,3]==shade)&(abs(x)<.009)&(y>.036)&(y<.071)&(z>.003)&(z<.08)
    assert valid.sum()==50,(w,valid.sum())
    return Surface(v,f[valid])

def audit(n):
    q,b=load(n)
    data={}
    for x in ordered(b):
        if x.prop is None or x.weapon not in ('pistol','smg10','huntingRifle'):continue
        x.apply(q)
        v,f,c,g=local(q,x,5)
        test=trigger(x.weapon)
        index=v[g==1]
        distance=np.abs(test.near(index)[:,0])
        contact=index[distance.argmin()]
        amount=posture(x)
        m=float(distance.min()*1000)
        data[x.label]=[amount,round(m,4),np.round(1000*contact,3).tolist()]
    for w in ('pistol','smg10','huntingRifle'):
        groups={k:v for k,v in data.items()if k.startswith(w+'/')}
        loaded=[v[1]for v in groups.values()if v[0]==1]
        safe=[v[1]for v in groups.values()if v[0]==0]
        print(n,w,len(loaded),'loaded mm',min(loaded),max(loaded),'rest',len(safe),min(safe,default=None),flush=True)
        assert max(loaded)<2.0 and (not safe or min(safe)>12.)
    save(stage(n)/'triggers.json',data)
if __name__=='__main__':
    for n in sys.argv[1:]:audit(n)
