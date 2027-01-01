"""Intersect new cage faces with texture charts in periodic parameter space.

The two triangulations never share an interior edge by construction. Transfer
every old material discontinuity as face-varying UV data. No surface element
may interpolate directly across a fold of the new driving mesh.
"""
import numpy as np
from scipy.sparse import csr_matrix


def _pairs(source, target):
    bins = {}
    def bins_for(cell):
        lo = np.floor(cell.min(0)*[32,88]).astype(int)
        hi = np.floor(cell.max(0)*[32,88]).astype(int)
        return [(x,y%88) for x in range(lo[0],hi[0]+1) for y in range(lo[1],hi[1]+1)]
    for j,c in enumerate(target):
        for tile in bins_for(c):
            bins.setdefault(tile,[]).append(j)
    src, dest = [],[]
    for i,c in enumerate(source):
        candidates = set()
        for tile in bins_for(c):
            candidates.update(bins.get(tile,()))
        src.extend([i]*len(candidates))
        dest.extend(sorted(candidates))
    return np.asarray(src),np.asarray(dest)


def _cross(a,b):
    return a[...,0]*b[...,1]-a[...,1]*b[...,0]


def coating(material, cells, base, uv, cage, triangles, domains):
    """Triangulate intersections of material triangles and driver cells.

    The returned rows express the same point on both surfaces. Welding is
    by the periodic chart coordinate. Output starts with material vertices.
    """
    left,right = _pairs(cells,domains)
    a,b = cells[left],domains[right].copy()
    b[:,:,1] += np.round((a[:,:,1]-b[:,:,1]).mean(1))[:,None]
    ab = a.max(1)-b.min(1)
    ba = b.max(1)-a.min(1)
    keep = ((ab>0)&(ba>0)).all(1)
    left,right,a,b = left[keep],right[keep],a[keep],b[keep]
    ai = np.linalg.inv(a[:,1:]-a[:,:1])
    bi = np.linalg.inv(b[:,1:]-b[:,:1])
    def bc(u):
        return np.concatenate([1-u.sum(-1,keepdims=True),u],axis=-1)
    ina = bc((a-b[:,:1])@bi).min(2)>=-1e-9
    inb = bc((b-a[:,:1])@ai).min(2)>=-1e-9
    d = b[:,None]-a[:,:,None]
    e = (np.roll(a,-1,axis=1)-a)[:,:,None]
    f = (np.roll(b,-1,axis=1)-b)[:,None]
    det = _cross(e,f)
    with np.errstate(invalid='ignore',divide='ignore'):
        x,y = _cross(d,f)/det,_cross(d,e)/det
    cut = (x>1e-9)&(x<1-1e-9)&(y>1e-9)&(y<1-1e-9)
    i,j,k = np.where(cut)
    p = np.vstack([a[ina],b[inb],a[i,j]+x[cut,None]*e[i,j,0]])
    owner = np.r_[np.where(ina)[0],np.where(inb)[0],i]
    # Deduplicate intersections on both sides of each seam.
    coords = np.vstack([material,p]).copy()
    coords -= np.floor(coords[:,1:])*np.array([0.,1.])
    token = np.round(coords*1e9).astype(np.int64)
    token[:,1] %= 10**9
    _,first,remap = np.unique(token,axis=0,return_index=True,return_inverse=True)
    order = np.argsort(first)
    index = np.argsort(order)[remap.ravel()]
    if not np.array_equal(index[:len(material)],np.arange(len(material))):
        raise ValueError('Material poles coincide')
    vert = index[len(material):]
    unique = np.unique(np.c_[owner,vert],axis=0,return_index=True)[1]
    p,owner,vert=p[unique],owner[unique],vert[unique]
    count = np.bincount(owner,minlength=len(a))
    means = np.column_stack([np.bincount(owner,w,minlength=len(a)) for w in p.T])
    q = p-means[owner]/count[owner,None]
    perm = np.lexsort((np.arctan2(q[:,1],q[:,0]),owner))
    start = np.cumsum(count)-count
    # Fan around the vertex giving the best worst child area.
    faces = []
    for size in range(3,count.max()+1):
        ids = start[count==size]
        polygon = perm[ids[:,None]+np.arange(size)]
        scores = []
        choices = []
        for shift in range(size):
            u = np.roll(polygon,shift,axis=1)
            tri = np.stack([np.broadcast_to(u[:,:1],u[:,1:-1].shape),u[:,1:-1],u[:,2:]],axis=-1)
            z = p[tri]
            scores.append(_cross(z[:,:,1]-z[:,:,0],z[:,:,2]-z[:,:,0]).min(1))
            choices.append(tri)
        if len(ids):
            best = np.argmax(scores,axis=0)
            faces.append(np.stack(choices)[best,np.arange(len(ids))].reshape(-1,3))
    f = np.vstack(faces)
    def pull(tri,chart,inv,m):
        vec = p-chart[owner,0]
        w = bc(np.einsum('ij,ijk->ik',vec,inv[owner]))
        _,sel = np.unique(vert,return_index=True)
        cols = tri[sel]
        return csr_matrix((w[sel].ravel(),(np.repeat(np.arange(len(sel)),3),cols.ravel())),
                          shape=(len(sel),m)),w
    src,w = pull(base[left[owner]],a,ai,len(material))
    shell,_ = pull(triangles[right[owner]],b,bi,len(cage))
    parents = left[owner[f[:,0]]]
    return vert[f], w[f]@uv[parents], parents, src, shell


def project_detail(shell, mesh, detail, q, arm, rel, guard, border):
    """Apply the independent panel solution at every material sample.

    Fine rest displacement fades over the first 0.58 radians of upper arm
    motion relative to the chest. The texture charts themselves never fade.
    """
    from scipy.spatial.transform import Rotation
    from skin76 import smooth
    alpha = Rotation.from_matrix(rel[7].T@rel[arm.j]).magnitude()
    result = shell @ mesh
    fraction = 1.-smooth(alpha/.58)
    if fraction > 0:
        orient = Rotation.from_quat(shell @ (arm.weight @ q))
        result += fraction*orient.apply(detail)
    return border+guard*(result-border)
