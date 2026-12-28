"""Soft inserts made over the already fitted cloth, only at open joints."""
from lens import *
def gussets(root,target):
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
    t=inv.reshape(-1,3);w=v[ids].copy()
    stock=np.concatenate([w,w])
    stock[:len(w),:3]+=.0064*ndir[ids]
    stock[len(w):,:3]+=.0025*ndir[ids]
    uv=np.stack([t.ravel(),np.roll(t,-1,axis=1).ravel()],1)
    _,idx,cnt=np.unique(np.sort(uv,1),return_index=True,return_counts=True,axis=0)
    a,b=uv[idx[cnt==1]].T
    wall=np.stack([b,a,a+len(w),b+len(w)],axis=1)
    faces=np.vstack([t,t[:,::-1]+len(w),wall[:,[0,1,2]],wall[:,[0,2,3]]])
    print('Flexible seals',len(stock),len(faces))
    np.savez(target,verts=stock,faces=faces.astype('i4'))
if __name__=='__main__':gussets(Path(sys.argv[1]),Path(sys.argv[2])/'buffer.npz')
