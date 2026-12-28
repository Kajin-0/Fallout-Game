"""Tapered fibres follow the Original's existing hair islands and forelock."""
from faces22 import *
def top(q,v,n=13700):
    rng=np.random.default_rng(231113)
    a=q.uv.mean(1)
    code=np.asarray(Image.open(Q/'surfaces/material.png'))
    mat=code[((1-a[:,1])*4095).astype(int),(a[:,0]*4095).astype(int)]
    which=(mat==40)&(v[q.faces].mean(1)[:,2]>1.603)
    f=q.faces[which]
    a,b,c=v[f].transpose(1,0,2)
    area=np.linalg.norm(np.cross(b-a,c-a),axis=1)
    i=np.searchsorted(np.cumsum(area)/area.sum(),(np.arange(n)+rng.random(n))/n)
    w=rng.exponential(size=(n,3));w/=w.sum(1,keepdims=True)
    p=np.einsum('ij,ijk->ik',w,v[f[i]])
    N=unit(np.einsum('ij,ijk->ik',w,normal(v,q.faces)[f[i]]))
    x,y,z=p.T;u=abs(x)
    s=np.sign(x)
    # Side part sweeps from the right temple. The hooked fringe grows
    # in the opposite direction down the forehead, as on the registered mesh.
    fr=bell((x-.028)/.012)*ease((y-.091)/.014)*ease((1.759-z)/.027)
    sd=ease((1.764-z)/.048)*ease((u-.034)/.034)
    crown=ease((z-1.703)/.054)
    part=2*ease((x-.033-.0015*np.sin(y*80))/.009)-1
    noise=rng.normal(size=(n,3))
    cluster=np.sin(x*141+y*62-z*114)+np.sin(x*91+y*81+z*167)
    slope=ease((.019-y)/.125)
    vec=np.c_[part*(1-sd)*crown*.91+.39*fr,-.79-.22*sd+fr*.97,
              -.78+.79*crown-.48*slope+.6*ease((y-.027)/.070)-.93*fr]
    vec[:,0]+=.115*cluster
    vec[:,1]+=.083*cluster
    vec[:,2]+=.095*cluster
    vec+=.094*noise
    tangent=unit(vec-(vec*N).sum(1)[:,None]*N)
    cross=unit(np.cross(N,tangent))
    rand=rng.standard_normal(n)
    length=(.012+.025*crown-.005*sd)*np.clip(1+.16*rand+.12*cluster,.53,1.59)
    length*=1-.55*fr-.33*ease((1.664-z)/.042)
    length=np.maximum(length,.003)
    steps=7
    t=np.linspace(0,1,steps+1)[None,:,None]
    a=p[:,None,:]+t*(tangent*length[:,None])[:,None,:]
    centers=v[f].mean(1)
    triN=unit(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]))
    _,near=cKDTree(centers).query(a,3)
    nearP=centers[near].mean(2)
    d=unit(triN[near].mean(2))
    d=unit(d*ease(t*3)+N[:,None,:]*(1-ease(t*3)))
    a-=((a-nearP)*d).sum(2,keepdims=True)*d*ease(t*3)
    a+=(nearP-a)*ease((np.linalg.norm(nearP-a,axis=2,keepdims=True)-.0035)/.012)*ease(t*2)
    height=(.00145+.0025*crown)*(1-.55*sd)*np.clip(1+.16*rand+.18*cluster,.36,1.9)
    a+=((height[:,None,None]*(np.sin(.93*np.pi*t)**.87+.29*t)-.001*(1-t)**5))*d
    phase=rng.uniform(0,2*np.pi,n)[:,None,None]
    a+=cross[:,None,:]*np.sin(5.6*t+phase)*ease(t*3)*(.00041+.00065*crown[:,None,None])
    section=3
    radius=(.00051+.00024*crown)*(1-.38*sd)*np.clip(1+.17*rand+.19*cluster,.41,1.5)
    width=radius[:,None,None]*(1-.988*t**1.66)*(.52+.5*ease(t*6))
    path=np.stack([a+width*(np.cos(g)*cross[:,None,:]+np.sin(g)*d*.59) for g in np.arange(section)*2*np.pi/section],2)
    start=np.arange(n*(steps+1)*section).reshape(n,steps+1,section)[:,:-1]
    end=np.roll(start,-1,axis=2)
    tri=np.stack([start,end,end+section,start,end+section,start+section],3).reshape(-1,3)
    y=path.reshape(-1,3)
    test=y[tri[0]]
    if np.cross(test[1]-test[0],test[2]-test[0])@(test.mean(0)-a[0,:2].mean(0))<0:tri=tri[:,::-1]
    col=np.clip(1+.17*cluster+.13*rand,.54,1.68)[:,None]*np.array([48,39,33])
    col=np.repeat(col,steps,axis=0)*np.tile(np.linspace(.81,1.09,steps),n)[:,None]
    col=np.repeat(col,section*2,axis=0)
    return y.astype('f'),tri.astype('i'),col.astype('f')
if __name__=='__main__':
    from motion22 import actor
    q=actor('Vault')
    v,f,c=top(q,q.v+np.load(O/'vault-shape.npy'))
    print(len(v),len(f))
    np.savez(O/'roots.npz',v=v,f=f,c=c)
