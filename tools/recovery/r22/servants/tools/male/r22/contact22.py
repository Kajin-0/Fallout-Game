"""Per digit grip measurement and constrained re-seating in weapon space."""
import ctypes as C
from functools import lru_cache
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from motion22 import *
import weapons22
import props
lib=C.CDLL(str(O/'surface22.so'))
lib.solids.restype=None
def ptr(a):
    assert a.flags.c_contiguous
    return C.c_void_p(a.ctypes.data)
def whole(a):return np.ascontiguousarray(a,'i')
def real(a):return np.ascontiguousarray(a,'d')
class Solid:
    def __init__(self,m):
        v,f,c=m
        verts,weld=np.unique(v,axis=0,return_inverse=True)
        mesh=weld.ravel()[f]
        a,b=mesh.ravel(),np.roll(mesh,1,1).ravel()
        n,labels=connected_components(csr_matrix((np.ones(len(a)),(a,b)),shape=(len(verts),)*2),directed=False)
        group=labels[mesh[:,0]]
        # An open component cannot certify penetration. Preserve its surface
        # in all absolute distance and triangle-triangle tests.
        edge=np.stack([np.minimum(a,b),np.maximum(a,b)],1)
        e,count=np.unique(edge,axis=0,return_counts=True)
        closed=np.ones(n,'i')
        closed[labels[e[count!=2,0]]]=0
        self.closed=closed
        order=np.argsort(group)
        self.v=real(verts)
        self.f=whole(mesh[order]);self.c=c[order]
        # Unused vertices can form empty components in a cropped
        # control surface. Native traversal needs an end for each.
        self.end=whole(np.r_[0,np.cumsum(np.bincount(group,minlength=n))])
        assert len(self.end)==n+1 and self.end[-1]==len(self.f)
        self.mask=closed[group[order]]
        self.stats=dict(shells=n,closed=int(closed.sum()),solidFaces=int(self.mask.sum()),total=len(f))
    def measure(self,points):
        p=real(points)
        r=np.empty((p.size//3,6),'d')
        lib.solids(len(self.closed),ptr(self.end),ptr(self.closed),ptr(self.v),ptr(self.f),len(r),ptr(p),ptr(r))
        return r.reshape(*p.shape[:-1],6)
@lru_cache(None)
def solid(w,legacy=''):
    return Solid(props.reference_model(w,legacy) if legacy else weapons22.model(w))

def relative(q,x,j):
    p=x.prop[:3];D=x.prop[3:].reshape(3,3)
    return D.T@(x.p[j+2]-p),D.T@x.palm(q.name,j)
def local(q,x,j):
    origin,axis=relative(q,x,j)
    v,f,c,g=hands.posed(q,j)
    p=x.prop[:3];D=x.prop[3:].reshape(3,3)
    return (v-p)@D,f,c,g
def contacts(q,x,j,old=False,extra=0):
    v,f,c,g=local(q,x,j)
    obj=solid(x.weapon,q.name if old else '')
    if extra:
        points=np.vstack((v,v[f].mean(1)))
        groups=np.r_[g,g[f[:,0]]]
    else:points=v;groups=g
    m=obj.measure(points)
    gap=np.array([m[groups==l,0].min()*1000 for l in range(6)])
    return gap
def overview(q,b,old=False):
    rec={}
    for x in ordered(b):
        if x.prop is None:continue
        x.apply(q)
        for j,kind in zip([5,9],x.kinds):
            if kind in ('rest','loose','open','wipe','brace','spread'):continue
            g=contacts(q,x,j,old,1)
            tag=x.weapon+' '+kind+(' L' if j==9 else ' R')
            rec.setdefault(tag,[]).append((x.label,g))
    for tag,t in sorted(rec.items()):
        g=np.stack([r[1] for r in t]);x,y=np.unravel_index(np.argmin(g),g.shape)
        print(tag,len(t),'min',np.round(g.min(0),1),'worst',t[x][0], 'max gap',np.round(g.min(1).max(),1),flush=True)
    return rec
if __name__=='__main__':
    for w in ['pistol','huntingRifle','smg10','spear']:print(w,solid(w).stats,flush=True)
    from cloth22 import install
    from controls22 import correct
    for n in sys.argv[1:]:
        q=actor(n);b=unique(original(q));install(q);b=correct(q,b)
        overview(q,b)
