"""Soft inserts made over the already fitted cloth, only at open joints."""
from lens import *
def slots(root):
    h=Look(root)
    m=h.bones.solve(read(root/'human.json'))[0]
    for name,i,k,bones,role in h.tags:
        if role=='cover':break
    else:raise ValueError('missing human uniform')
    v=h.v[i:k];f=h.f[(h.f[:,0]>=i)&(h.f[:,0]<k)]-i
    # Use the dressed anatomy, including the actual bone influences, as the last.
    P=skin(v,m);p=P[f]
    nn=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    norm=np.stack([np.bincount(f.ravel(),np.repeat(u,3)) for u in nn.T],axis=1)
    norm/=np.maximum(1.e-10,np.linalg.norm(norm,axis=1)[:,None])
    a,b=v[:,3:5].astype(int).T
    M=m[b]+(m[a]-m[b])*v[:,5,None,None]
    ndir=np.linalg.solve(M[:,:,:3],norm[:,:,None])[:,:,0]
    x,y,z=p.mean(1).T;u=abs(x)
    use=((u>.11)&(z>1.21)&(z<1.522))|((u>.235)&(z>1.064)&(z<1.30))
    # Soft thigh gasket covers the upper end of the long shell at knee lift.
    use|=((z>.738)&(z<1.318)&(u<.22))
    use|=(z>.411)&(z<.59)
    use|=(z>.112)&(z<.277)
    # Cut one contiguous boundary at each vertex.
    for _ in range(9):
        sel=f[use]
        edges=np.sort(np.c_[sel.ravel(),np.roll(sel,1,axis=1).ravel()],1)
        edges,n=np.unique(edges,axis=0,return_counts=True)
        bad=np.flatnonzero(np.bincount(edges[n==1].ravel())>2)
        if not len(bad):break
        use|=np.isin(f,bad).any(1)
    assert not len(bad)
    subset=f[use]
    ids,inv=np.unique(subset.ravel(),return_inverse=True)
    return i+ids

def repattern(src,dest,obj,v):
    # Keep the original cut topology and thickness. Transfer deformation
    # by exact cloth index to the paired surfaces of each expansion joint.
    k=slots(src)
    l,r=next(t[1:3] for t in obj.tags if t[-1]=='buffer')
    assert r-l==2*len(k)
    h=Look(src,'human')
    now=np.load(dest/'human.npz')['verts']
    assert np.array_equal(v[l:l+len(k),5],now[k,5])
    delta=now[k,:3]-h.v[k,:3]
    v[l:r,:3]=obj.v[l:r,:3]+np.tile(delta,(2,1))
