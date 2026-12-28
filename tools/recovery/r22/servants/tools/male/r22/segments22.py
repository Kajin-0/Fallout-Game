"""Independent volume checks on transported, closed limb and waist bands.
Keep exactly the same vertex ids in the two releases. Each band is one
connected mesh with two end rings. Close its boundary with two extra
measurement-only fans. Use signed volumes, not the surface warp test.
No cuts, caps or material changes are applied to a rendered vertex.
"""
from motion22 import *
from scipy.sparse.csgraph import connected_components
from scipy.sparse import csr_matrix
def group(e):
    vs,m=np.unique(e,return_inverse=True)
    u,v=m.reshape(-1,2).T
    conn=csr_matrix((np.ones(len(e)),(u,v)),shape=(len(vs),len(vs)))
    num,w=connected_components(conn,directed=False)
    return [np.flatnonzero(w[u]==i) for i in range(num)]
def bands(faces):
    edges=np.stack((faces,faces[:,[1,2,0]]),2).reshape(-1,2)
    # Largest connected subset by edge count. Reject a non-manifold
    # or inconsistently oriented band, or an opening along its side.
    ids=max(group(edges),key=len)
    edges=edges[ids]
    assert len(edges)%3==0 and np.all(ids[::3]%3==0)
    f=faces[ids[::3]//3]
    stride=int(edges.max())+1
    e=edges.astype('i8')
    x=e[:,0]*stride+e[:,1];r=e[:,1]*stride+e[:,0]
    if len(np.unique(x))<len(x):return
    ends=edges[~np.isin(x,r)]
    if len(ends)<12:return
    if not np.array_equal(*[np.sort(k) for k in ends.T]):return
    loops=group(ends)
    if len(loops)!=2:return
    return f,[ends[i] for i in loops]
def cap(v,ring):
    a=v[ring[:,0]].mean(0)
    f=v[ring]
    area=np.cross(f[:,0]-a,f[:,1]-a).sum(0)*.5
    return a,area
def measure(v,region):
    f,ends=region
    # Determinants from one common origin. Reverse the boundary winding
    # on each cap so every original boundary edge has a reversed edge.
    c0,n0=cap(v,ends[0]);c1,n1=cap(v,ends[1])
    origin=(c0+c1)*.5
    a,b,c=[v[k]-origin for k in f.T]
    body=np.einsum('ij,ij->',np.cross(a,b),c)/6.
    volume=body-((c0-origin)@n0+(c1-origin)@n1)/3.
    return np.r_[volume,mag(n0),mag(n1),mag(c1-c0)]
def select(q,j):
    rest=np.linalg.inv(q.bind)[:,:3,3]
    v=q.v.astype('d')
    u=unit(rest[j+1]-rest[j])
    length=mag(rest[j+1]-rest[j])
    axis=(v-rest[j])@u
    radial=mag((v-rest[j])-axis[:,None]*u)
    if j==1:
        poses=[(.05,.40),(-.06,.455),(.11,.41),(.0,.31)]
    elif j in (5,9):
        poses=[(.64,.91),(.67,.91),(.69,.96),(.75,.92),(.74,.98),(.58,.88)]
    elif j in (12,16):
        poses=[(.34,.77),(.38,.75),(.47,.80),(.48,.71)]
    else:
        poses=[(.19,.79),(.27,.71),(.32,.76),(.40,.69)]
    rad=q.scale*(.269 if j==1 else (.187 if j>11 else .156))
    for a,b in poses:
        test=(axis>a*length)&(axis<b*length)&(radial<rad)
        f=q.faces[test[q.faces].all(1)]
        if len(f)<20:continue
        sec=bands(f)
        if sec is None:continue
        f,ends=sec
        if len(f)<.5*test.sum() or min(map(len,ends))<6:continue
        ends.sort(key=lambda r:np.mean(axis[r]))
        norms=[cap(v,r)for r in ends]
        if any(abs(unit(n)@u)<.935 for c,n in norms):continue
        # A ring must not include a spur of chest through the armhole.
        # Topology alone cannot distinguish a thin, folded-back branch.
        if any(np.ptp(axis[r])>.29*length for r in ends):continue
        if j in (5,9) and max(np.ptp(axis[r]) for r in ends)>.112*length:continue
        if np.mean(axis[ends[1]])-np.mean(axis[ends[0]])<(b-a)*length*.65:continue
        if any(abs(n@u)<.001 or mag(np.cross(c-rest[j],u))>rad*.56 for c,n in norms):continue
        y=measure(v,sec)
        if abs(y[0])<.00015:continue
        return sec,y,dict(section=[a,b],faces=len(f),points=list(map(len,ends)),
                liters=round(float(abs(y[0])*1e3),6),squareCm=np.round(1e4*y[1:3],2).tolist())
class Sections:
    def __init__(self,q):
        self.collection={}
        self.meta={}
        for j in (1,5,6,9,10,12,13,16,17):
            s=select(q,j)
            if s is None:
                self.meta[NAMES[j]]=None;continue
            sec,y,m=s
            self.collection[NAMES[j]]=(sec,y)
            self.meta[NAMES[j]]=m
    def sample(self,v):
        v=np.asarray(v,'d')
        return {k:np.round(measure(v,s)/y,6).tolist()for k,(s,y)in self.collection.items()}
if __name__=='__main__':
    for n in sys.argv[1:]:
        q=actor(n)
        print(n,Sections(q).meta,flush=True)

class FittedRings:
    """Material markers centered at the elbows and knees. A diagnostic of
    sliding *including* designed strap travel, not a joint length test.
    Transport the same average bind offsets by the two adjacent rigid
    matrices. Resolve the difference both along and across the resulting
    joint bisector. Use the source weights only to identify the samples.
    """
    def __init__(self,q):
        self.parts={}
        self.meta={}
        p=np.linalg.inv(q.bind)[:,:3,3]
        w=getattr(q,'input_weights',q.w)
        for j in [5,9,12,16]:
            arm=j<12
            marker=('elbow' if arm else 'knee')+('.R' if j in (5,12) else '.L')
            hinge=p[j+1]
            n=unit(unit(p[j+1]-p[j])+unit(p[j+2]-p[j+1]))
            c=(q.v-hinge)/q.scale
            axis=c@n
            r=mag(c-axis[:,None]*n)
            ids=np.flatnonzero((r<(.124 if arm else .155))&
                    (w[:,j]+w[:,j+1]>.73)&(abs(axis)<.011))
            if len(ids)<5:
                self.meta[marker]=None
                continue
            center=q.v[ids].astype(float).mean(0)
            self.parts[marker]=j,ids,np.r_[center,1.]
            self.meta[marker]=dict(count=len(ids),ids=sha(ids.astype('<i4')),
                    offsetMm=np.round((center-hinge)*1000,3).tolist())
    def check(self,q,x,v):
        t=x.matrix(q)@q.bind
        cost={}
        for k,(j,ids,c) in self.parts.items():
            goal=((t[j,:3]+t[j+1,:3])*.5)@c
            real=v[ids].mean(0)
            u=unit(x.p[j+1]-x.p[j]);w=unit(x.p[j+2]-x.p[j+1])
            axis=unit(u+w)
            delta=real-goal
            cost[k+'Mm']=float(mag(delta)*1000.)
            cost[k+'CrossMm']=float(mag(np.cross(delta,axis))*1000.)
        return cost
