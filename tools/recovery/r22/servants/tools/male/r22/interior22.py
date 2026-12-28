"""Check same-region creases as well as interfaces between limbs.
Flag witnesses on different material points, without counting adjacent
triangles which share a vertex or a fold present in the unposed input.
"""
from library22 import *
from probe22 import Surface,zones,lib,C,ptr,real,data
from multiprocessing import get_context
import gzip,time,sys,re
lib.sameSurface.argtypes=[ptr,ptr,C.c_int,ptr,ptr]
lib.sameSurface.restype=C.c_int
class Inner:
    def __init__(self,q):
        self.q=q
        self.v=real(q.v)
        t=self.v[q.faces]
        self.area=.5*mag(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]))
        self.body=Surface(self.v,q.faces,*zones(q))
        self.capacity=60000
        self.existing=np.array([],np.int64)
        pair,delta=self.scan(self.v)
        self.existing=self.code(pair)
        ix,n=self.body.intersected(self.body)
        assert 2*len(pair)==n and np.array_equal(np.unique(pair),ix)
    def code(self,pairs):
        return pairs.max(1).astype('i8')*len(self.area)+pairs.min(1)
    def scan(self,v):
        s=self.body;s.update(v)
        m=self.capacity
        pairs=np.empty((m,2),'i');delta=np.empty(m,'f')
        n=lib.sameSurface(s.index,data(self.v),m,data(pairs),data(delta))
        if n>m:
            self.capacity=n
            return self.scan(v)
        idx=np.flatnonzero(~np.isin(self.code(pairs[:n]),self.existing))
        return pairs[idx],delta[idx]
    def check(self,v):
        pairs,dist=self.scan(v)
        a=self.area;s=self.body
        ids=np.unique(pairs)
        regions={}
        for j in np.unique(s.h[ids]):
            mask=(s.h[pairs]==j).any(1)
            part=ids[s.h[ids]==j]
            regions[NAMES[j]]=[int(len(part)),round(float(dist[mask].max()),4),float(a[part].sum()*1e6)]
        info=dict(faces=len(ids),pairs=len(pairs),newAreaPct=float(100.*a[ids].sum()/a.sum()),
                  over10=int((dist>10).sum()),peakMm=float(dist.max(initial=0.)),parts=regions)
        if pairs.size:
            k=int(dist.argmax());f=pairs[k]
            info.update(tri=f.tolist(),where=np.round(1000*self.v[self.q.faces[f]].mean(1),2).tolist())
        return info
def measure(x):
    x.apply(test.q)
    return x.label,test.check(test.q.deform())
def audit(n,tag,pattern,old,cpus=3):
    global test
    if old:
        q=actor(n);b=unique(original(q))
    else:q,b=load(n)
    test=Inner(q)
    chosen=[x for x in ordered(b)if re.search(pattern,x.label)]
    print(n,tag,len(chosen),'bind pairs',len(test.existing),flush=True)
    start=time.time();out={}
    with get_context('fork').Pool(cpus)as pool:
        for i,(k,v) in enumerate(pool.imap(measure,chosen,chunksize=3)):
            out[k]=v
            if len(chosen)<37 or i%100==99:
                print(n,tag,i+1,k,v['faces'],round(v['newAreaPct'],3),round(v['peakMm'],2),round(time.time()-start,2),flush=True)
    result=dict(bindPairs=len(test.existing),values=out)
    with gzip.open(Q/'logs'/('interior-'+n+'-'+tag+'.json.gz'),'wt') as f:json.dump(result,f,separators=(',',':'))
    print(n,tag,len(out),'seconds',round(time.time()-start,1),flush=True)
if __name__=='__main__':
    p=sys.argv[3]if len(sys.argv)>3 else '.'
    for n in sys.argv[1].split(','):
        audit(n,sys.argv[2],p,sys.argv[2].startswith('parent'),int(os.environ.get('WORKERS',3)))
