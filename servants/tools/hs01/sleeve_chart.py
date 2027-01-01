"""Annular material chart between chest and distal sleeve boundaries."""
import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.csgraph import dijkstra
from scipy.sparse.linalg import spsolve
from skin76 import norm


def chart(xyz, faces, start, finish):
    """Flatten a manifold strip with a periodic transverse coordinate.

    Use a dual path as a unit period, so no meridian is pinned in space.
    Interpolate both chart coordinates on the universal covering strip.
    """
    n = len(xyz)
    h = np.stack((faces, np.roll(faces, -1, axis=1)), axis=2).reshape(-1, 2)
    ed, inv, count = np.unique(np.sort(h, axis=1), axis=0, return_inverse=True,
                               return_counts=True)
    if count.max() > 2:
        raise ValueError('Nonmanifold sleeve')
    inv = inv.ravel()
    cuts = np.argsort(inv)
    pos = np.cumsum(count)-count
    first, last = cuts[pos], cuts[pos+count-1]
    boundary = first[count == 1]
    loops = []
    for rim in (start, finish):
        rim = np.unique(rim)
        strip = boundary[np.isin(h[boundary, 0], rim)]
        if len(rim) != len(strip):
            raise ValueError("Unexpected boundary")
        loops.append(strip)
    # The seam is a flow through the dual, from one rim to the other.
    # Bias to a short path, independent of mesh sampling rate.
    cent = xyz[faces].mean(1)
    m = len(faces)
    p, q = first//3, last//3
    origin, end = loops
    q[inv[origin]] = m
    q[inv[end]] = m+1
    costs = norm(cent[first//3]-cent[last//3]) + .0001
    path = csr_matrix((costs, (p,q)), (m+2,m+2))
    _, prev = dijkstra(path, indices=m, directed=False, return_predecessors=True)
    pairs = dict(zip(zip(p,q),first))
    pairs.update(zip(zip(q,p),last))
    winding = np.zeros(len(h))
    node = m+1
    while node != m:
        before = prev[node]
        edge = pairs[before,node]
        if before == m:
            winding[edge] = -1
        else:
            winding[edge] = 1
            if node != m+1:
                winding[pairs[node,before]] = -1
        node = before
    if not np.all(winding.reshape(-1,3).sum(1)==0):
        raise ValueError("Bad flow")
    coords = np.zeros((n,2))
    fixed = np.zeros(n,bool)
    for j, rim in enumerate(loops):
        seam = rim[winding[rim]!=0][0]
        # The unwrapped angle increases in the boundary direction at the exit.
        a,b = h[rim].T if j else h[rim,::-1].T
        successor = dict(zip(a,b))
        at = h[seam,j]
        chain = [at]
        for _ in range(len(rim)):
            chain.append(successor[chain[-1]])
        if chain[-1] != at or len(set(chain)) != len(rim):
            raise ValueError('Rim is not a simple cycle')
        points = xyz[chain]
        distance = np.r_[0,np.cumsum(norm(np.diff(points,axis=0)))]
        fixed[chain] = True
        coords[chain[:-1],0] = j
        coords[chain[:-1],1] = distance[:-1]/distance[-1]
    a,b = h[first].T
    lengths = norm(xyz[a]-xyz[b])
    weights = 1./np.maximum(.0001,lengths)
    g = csr_matrix((weights,(a,b)),(n,n))
    g = g+g.T
    L = (diags(g.sum(1).A1)-g).tocsr()
    # A constant angular shift on the second rim minimizes shear energy.
    free = ~fixed
    def solve(rhs, x):
        x[free] = spsolve(L[free][:,free], (rhs-L@x)[free])
    rhs = np.zeros((n,2))
    np.add.at(rhs[:,1],a,weights*winding[first])
    np.add.at(rhs[:,1],b,-weights*winding[first])
    solve(rhs, coords)
    ds, da = (coords[b]-coords[a]).T
    coords[:,1] -= coords[:,0]*np.sum(weights*ds*(da+winding[first]))/np.sum(weights*ds**2)
    cells = coords[faces].copy()
    cells[:,:,1] += np.c_[np.zeros(m),np.cumsum(winding.reshape(-1,3)[:,:2],axis=1)]
    area = np.linalg.det(cells[:,1:]-cells[:,:1])
    if (area <= 0).any():
        raise ValueError(('inverted parametrization',area.min(),area.max(),sum(area<=0)))
    return coords, cells


def sample(cells, points):
    """Barycentric pullback of a periodic grid onto a measured surface."""
    faces = np.full(len(points),-1,int)
    bary = np.zeros((len(points),3))
    # Bins only limit candidate tests. Exact triangle coordinates choose the face.
    nx,ny=40,96
    q = points.copy()
    q[:,1] %= 1.
    u,v = np.floor(q*[nx,ny]).astype(int).T
    bins = {}
    for j,k in enumerate(u*ny+v):
        bins.setdefault(k,[]).append(j)
    inv = np.linalg.inv(cells[:,1:]-cells[:,:1])
    low = np.floor((cells.min(1)-1e-10)*[nx,ny]).astype(int)
    high = np.floor((cells.max(1)+1e-10)*[nx,ny]).astype(int)
    for i,((a,b),(c,d)) in enumerate(zip(low, high)):
        ids = []
        for x in range(max(0,a),min(c,nx)+1):
            for y in range(b,d+1):
                ids.extend(bins.get(x*ny+y%ny,()))
        if ids:
            idx = np.array(ids)
            p = q[idx]-cells[i,0]
            p[:,1] -= np.round(p[:,1])
            val = p@inv[i]
            z = np.c_[1-val.sum(1),val]
            keep = z.min(1)>-1.e-8
            faces[idx[keep]]=i
            bary[idx[keep]]=z[keep]
    if np.any(faces<0):
        raise ValueError('Unmapped garment samples')
    return faces,bary


def cage(xyz, faces, rims, uv, cells, rows=32, columns=88):
    """Make a quad sleeve with branching columns in the two axillary banks.

    The exceptional poles mark the ends of subdivided columns. Stitch the
    two openings by merging cyclic angle lists. Only rim points are reused.
    """
    base = np.arange(columns)/columns
    # Anchor the fans between the chest and armpit on each side.
    on = xyz[rims[0]]
    loc = uv[rims[0],1]%1
    bottom = loc[np.argmin(on[:,2])]
    def flank(t):
        return bottom + .70*((t-bottom+.5)%1.-.5)
    mid = base+.5/columns
    sectors = [flank(loc[np.argmax(on[:,1])]),flank(loc[np.argmin(on[:,1])])]
    fold = np.minimum.reduce([abs((mid-s+.5)%1.-.5) for s in sectors]) < .072
    front = np.sort(np.r_[base,mid[fold]])
    meridians = [front if i<rows//3 else base for i in range(1,rows)]
    points = np.vstack([np.c_[np.full(len(t),i/rows),t] for i,t in enumerate(meridians,1)])
    ref, weights = sample(cells, points)
    bc = faces[ref]
    grid = np.sum(xyz[bc]*weights[:,:,None],axis=1)
    edge = np.concatenate(rims)
    v = np.vstack((grid,xyz[edge]))
    seam = np.arange(len(grid),len(v))
    index = np.split(np.arange(len(grid)),np.cumsum(list(map(len,meridians)))[:-1])
    quads, ends = [], []
    for i,(lo,hi) in enumerate(zip(index,index[1:])):
        a = np.searchsorted(meridians[i],meridians[i+1])
        for j in range(len(hi)):
            k = (j+1)%len(hi)
            left,right = lo[a[j]],lo[a[k]]
            if (a[k]-a[j])%len(lo)==2:
                extra = lo[a[j]+1]
                ends.append([left,hi[j],extra])
                left = extra
            quads.append([left,hi[j],hi[k],right])
    for end,rim in enumerate(rims):
        angles = uv[rim,1]%1
        order = np.argsort(angles)
        offset = len(grid)+(len(rims[0]) if end else 0)
        wall = offset+order
        angles = angles[order]
        if end:
            inner,outer = index[-1],wall
            lhs,rhs = meridians[-1],angles
        else:
            inner,outer = wall,index[0]
            lhs,rhs = angles,meridians[0]
        # Join nearest points on adjacent rows rather than shearing diagonals.
        x = y = -1
        def nextmid(angles, i):
            if i+1 == len(angles):
                return np.inf
            return (angles[i]-(i<0)+angles[i+1])/2
        while x+1<len(inner) or y+1<len(outer):
            if nextmid(lhs,x)<nextmid(rhs,y):
                ends.append([inner[x],outer[y],inner[x+1]])
                x+=1
            else:
                ends.append([inner[x],outer[y],outer[y+1]])
                y+=1
    quads = np.asarray(quads)
    return dict(v=v, q=quads, hem=np.asarray(ends), edges=edge, seam=seam,
                uv=np.vstack([points,uv[edge]]), corners=bc, bary=weights)


def attached(mesh, material):
    """Map fine displacement samples to the independent driver faces."""
    q = mesh['q']
    tri = np.vstack([q[:,[0,1,2]], q[:,[0,2,3]], mesh['hem']])
    cells = mesh['uv'][tri].copy()
    delta = cells[:,:,1]-cells[:,:1,1]
    cells[:,:,1] -= np.round(delta)
    if np.min(np.linalg.det(cells[:,1:]-cells[:,:1])) <= 0:
        raise ValueError("Bad zipper orientation")
    parent, weights = sample(cells, material)
    h = csr_matrix((weights.ravel(),(np.repeat(np.arange(len(parent)),3),
                  tri[parent].ravel())),(len(parent),len(mesh['v'])))
    return h, tri, cells


def sew(outside_faces, patches):
    """Compact the excised surface and weld both quad panels to shared openings.

    Source indices in keep are exclusively exterior/boundary landmarks. Append
    the free vertices of each panel in order. No old interior vertices remain.
    """
    keep, remap = np.unique(outside_faces, return_inverse=True)
    body = remap.reshape(-1,3)
    cursor = len(keep)
    panels = []
    fans = []
    for mesh, seam in patches:
        boundary = np.searchsorted(keep,seam)
        if not np.array_equal(keep[boundary],seam):
            raise ValueError("Unpaired sleeve border")
        n = len(mesh['v']) - len(boundary)
        lookup = np.r_[np.arange(cursor,cursor+n),boundary]
        cursor += n
        panels.append(lookup[mesh['q']])
        fans.append(lookup[mesh['hem']])
    return keep, body, np.concatenate(panels), np.concatenate(fans)
