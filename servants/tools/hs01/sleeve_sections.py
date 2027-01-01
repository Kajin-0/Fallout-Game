"""Independent mesh sections. Reject a contour shared with torso geometry."""
import numpy as np


def contours(xyz, triangles, height, radius):
    """Return signed-area loops winding once about the arm axis.

    Positions are expressed in a frame with its z-axis along the arm.
    The radius limit applies to the entire loop. An unclosed section
    is unresolved, e.g. when upper arm and chest form one large section.
    """
    signed = xyz[:,2] - height
    lower = signed[triangles] < 0
    cross = triangles[lower.any(1) & ~lower.all(1)]
    if not len(cross):
        return []
    # Traverse the triangles consistently. Each directed section runs
    # from the ascending to the descending edge.
    below = signed[cross] < 0
    ascend = below & ~np.roll(below,-1,axis=1)
    descend = ~below & np.roll(below,-1,axis=1)
    def key(side):
        i = side.argmax(1)
        q = np.arange(len(i))
        a,b = cross[q,i],cross[q,(i+1)%3]
        return np.minimum(a,b).astype(np.int64)*len(xyz)+np.maximum(a,b),a,b
    k,a,b = key(ascend)
    v,_,_ = key(descend)
    ratio = (signed[a]/(signed[a]-signed[b]))[:,None]
    points = xyz[a,:2]+ratio*(xyz[b,:2]-xyz[a,:2])
    links = dict(zip(k,v))
    coords = dict(zip(k,points))
    rings = []
    while links:
        tip = start = next(iter(links))
        walk = []
        while tip in links:
            walk.append(coords[tip])
            tip = links.pop(tip)
        if tip != start or len(walk)<3:
            continue
        p = np.array(walk)
        if np.max((p*p).sum(1))>radius**2:
            continue
        q = np.roll(p,-1,axis=0)
        det = p[:,0]*q[:,1]-p[:,1]*q[:,0]
        winding = np.arctan2(det,(p*q).sum(1)).sum()/(2*np.pi)
        if abs(abs(winding)-1)<.00001:
            rings.append((abs(det.sum())*.5,p))
    return rings


def radial_samples(xyz, triangles, stations, angles, limit=.117):
    """First radial surface and number of crossings within the local radius.

    Positions are in a shaft frame with axial coordinate in column 1.
    Phi is measured from anterior towards medial. The face indices and
    barycentric coordinates can be frozen at rest for material tracking.
    A missing ray can mean the axis is outside the sleeve. Multiple hits
    may indicate folded material or an adjacent surface.
    """
    where = np.full((len(stations), len(angles)), -1, dtype=int)
    hits = np.zeros_like(where)
    bary = np.zeros(where.shape+(3,))
    distance = np.full(where.shape, np.nan)
    sa, ca = np.sin(angles), np.cos(angles)
    y = xyz[:,1][triangles]
    lower,upper = y.min(1),y.max(1)
    for m,s in enumerate(stations):
        ids = np.flatnonzero((lower<=s)&(upper>s))
        tri = triangles[ids]
        if not len(ids):
            continue
        x,y,z=xyz[tri].transpose(2,0,1)
        plane = z[None]*ca[:,None,None]-x[None]*sa[:,None,None]
        weights = np.cross(plane, y-s)
        det = weights.sum(2)
        good = abs(det)>1.e-15
        weights /= np.where(good,det,1.)[:,:,None]
        u = np.sum(weights*x,axis=2)*ca[:,None]+np.sum(weights*z,axis=2)*sa[:,None]
        take = good & (weights.min(2)>=-1.e-8) & (u>0) & (u<limit)
        for a in range(len(angles)):
            pos = np.flatnonzero(take[a])
            if not len(pos):
                continue
            k = pos[np.argmin(u[a,pos])]
            where[m,a] = ids[k]
            hits[m,a] = 1+np.count_nonzero(np.diff(np.sort(u[a,pos]))>1.e-7)
            bary[m,a] = weights[a,k]
            distance[m,a] = u[a,k]
    return where, bary, distance, hits
