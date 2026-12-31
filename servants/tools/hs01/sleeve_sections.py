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
