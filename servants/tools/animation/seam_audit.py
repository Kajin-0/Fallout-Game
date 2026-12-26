"""Audit physical cells without changing animation origins or source pixels.

Use the fixed pitch for pose coordinates. Ownership of foreground crossing a
straight boundary is recorded separately as a monotone gap between silhouettes.
"""
import hashlib
import numpy as np


def clear_seam(alpha, nominal, spread):
    """Find a gap top-to-bottom. Return x of the first pixel on the right."""
    left=max(1,nominal-spread)
    right=min(alpha.shape[1],nominal+spread+1)
    options=np.arange(left,right,dtype='i')
    cost=(options-nominal)**2*.002
    wall=(alpha[:,options-1]&alpha[:,options])*1.e8
    wall+=(alpha[:,options-1]|alpha[:,options])*1.e3
    prev=wall[0]+cost
    routes=np.zeros(wall.shape,'i1')
    for y in range(1,wall.shape[0]):
        candidates=np.stack([prev,np.r_[np.inf,prev[:-1]+1],np.r_[prev[1:]+1,np.inf]])
        direction=np.argmin(candidates,axis=0)
        routes[y]=(direction==2).astype('i1')-(direction==1)
        prev=candidates.min(axis=0)+wall[y]+cost
    j=int(np.argmin(prev))
    seam=np.empty(len(wall),'i')
    for y in range(len(wall)-1,-1,-1):
        seam[y]=options[j]
        j+=int(routes[y,j])
    return seam


def partition(mask,x,y):
    """Record only deviations from a rectangular partition."""
    rows=len(y)-1
    cols=len(x)-1
    xx,yy=np.arange(mask.shape[1]),np.arange(mask.shape[0])
    parts=(np.searchsorted(y[1:-1],yy,side='right')[:,None]*cols+
           np.searchsorted(x[1:-1],xx,side='right')[None,:]).astype('i2')
    paths=[]
    for axis,edges,pixels,index,scale in [('x',x,mask,parts,1),('y',y,mask.T,parts.T,cols)]:
        for k,v in enumerate(edges[1:-1],1):
            crossing=pixels[:,v-1]&pixels[:,v]
            if not crossing.any():
                continue
            spread=int(round(.24*(edges[k+1]-edges[k-1])/2))
            seam=clear_seam(pixels,v,spread)
            for j,z in enumerate(seam):
                if z<v:index[j,z:v]+=scale
                if z>v:index[j,v:z]-=scale
            path=np.flatnonzero(np.r_[True,np.diff(seam)!=0])
            paths.append(dict(axis=axis,edge=k,straight_crossing=int(crossing.sum()),
                              steps=[[int(r),int(seam[r])] for r in path]))
    remaining=0
    for data,ids in [(mask,parts),(mask.T,parts.T)]:
        remaining+=int((data[:,1:]&data[:,:-1]&(ids[:,1:]!=ids[:,:-1])).sum())
    assert 0<=parts.min()<=parts.max()<rows*cols
    return parts,paths,remaining


def audit(pixels,mask,x,y):
    parts,paths,remaining=partition(mask,x,y)
    n=(len(x)-1)*(len(y)-1)
    py,px=np.where(mask)
    ids=parts[py,px]
    counts=np.bincount(ids,minlength=n)
    assert counts.sum()==mask.sum()
    bounds=[]
    digest=[]
    order=np.argsort(ids,kind='stable')
    offsets=np.r_[0,counts.cumsum()]
    for i in range(n):
        take=order[offsets[i]:offsets[i+1]]
        if not len(take):
            bounds.append(None)
            digest.append(None)
            continue
        a,b=px[take],py[take]
        l,r=int(a.min()),int(a.max())+1
        t,d=int(b.min()),int(b.max())+1
        bounds.append([l,t,r,d])
        # A second hash detects exact translated repeats, even where the
        # remaster is nonuniformly spaced. Bounds never affect registration.
        h=hashlib.sha256(np.stack([a-l,b-t],axis=1).astype('<i4').tobytes())
        h.update(pixels[b,a].tobytes())
        digest.append(h.hexdigest())
    dupes=[[i,digest.index(k)] for i,k in enumerate(digest) if k and k in digest[:i]]
    return dict(steps=paths,remaining_crossings=remaining,occupied=counts.tolist(),
                blank=np.where(counts==0)[0].tolist(),translated_exact=dupes,
                bounds=bounds,foreground_sha256=digest)
