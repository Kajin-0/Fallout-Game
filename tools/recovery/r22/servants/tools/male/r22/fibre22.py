"""Dialogue-only fine brow hairs follow barycentric coordinates on the
deformed mesh. The motion-distance shader uses the matching density map.
"""
from faces22 import *

def patch(i,coords):
    # Intersect front-facing triangles at the strand samples in rest space.
    # Use the existing fitted sculpt for both position and orientation.
    v=fit(sculpt(i))
    n=normal(v,faces)
    tri=xyz[faces]
    ok=(tri[:,:,1].min(1)>.13)&(tri[:,:,2].min(1)<.48)&(tri[:,:,2].max(1)>.14)
    f=faces[ok]
    tri=tri[ok][:,:,[0,2]]
    A=tri[:,0]
    B=(tri[:,1:]-A[:,None])
    good=abs(np.linalg.det(B))>1.e-10
    f=f[good];A=A[good];B=B[good]
    inv=np.linalg.inv(B)
    tree=cKDTree(tri[good].mean(1))
    ids=[];samples=[]
    for start in range(0,len(coords),1200):
        x=coords[start:start+1200]
        _,which=tree.query(x,32)
        uv=((x[:,None,None]-A[which][:,:,None])@inv[which])[:,:,0]
        bary=np.concatenate([1-uv.sum(-1,keepdims=True),uv],-1)
        score=bary.min(-1)
        top=np.argmax(score,1)
        pick=(np.arange(len(top)),top)
        ids.extend(f[which[pick]])
        samples.extend(bary[pick])
    ids=np.array(ids);weight=np.array(samples)
    assert weight.min()>-.12,weight.min()
    def bake(a):return (weight[:,:,None]*a[ids]).sum(1)
    return bake(v),unit(bake(n))

def brow(i):
    rng=np.random.default_rng(22417+i)
    a=rng.uniform(.043,.337,1420)
    s=rng.choice([-1.,1.],len(a))
    x=s*a
    line,rim,width=brow_guide(i,x)
    z=line+np.clip(rng.normal(-.33,.68,len(x)),-1.98,1.26)*width
    k=np.clip((a-.061)/.244,0,1)
    length=rng.uniform(.022,.049,len(x))
    slope=.75-.8*k+rng.normal(0,.22,len(x))
    alpha=length/np.sqrt(1+slope*slope)
    dx=alpha*s
    dz=alpha*slope-(z-line)*.52
    t=np.linspace(0.,1.,5)
    b=x[:,None]+dx[:,None]*t
    z=z[:,None]+dz[:,None]*t+(.0028-.004*k[:,None])*np.sin(t*np.pi)
    valid=rng.random(len(x))<rim
    if i==2:valid&=np.all(abs(b-.245+.35*(z-.336))>.005,1)
    b=b[valid];z=z[valid];x=x[valid]
    count=len(x)
    p,n=patch(i,np.stack([b,z],-1).reshape(-1,2))
    p=p.reshape(count,-1,3);n=n.reshape(p.shape)
    p+=n*(.001*np.array([-.18,.27,.54,.60,.38]))[None,:,None]
    tangent=unit(np.gradient(p,axis=1))
    side=unit(np.cross(tangent,n));normal=unit(np.cross(side,tangent))
    angles=np.arange(3)*2*np.pi/3
    sweep=np.cos(angles)[:,None]*side[:,:,None]+np.sin(angles)[:,None]*normal[:,:,None]
    r=rng.uniform(.000066,.000141,(count,1,1,1))*(1.-t*.84)[None,:,None,None]
    v=p[:,:,None]+r*sweep
    h=np.arange(v.size//3).reshape(count,5,3)
    a=h[:,:-1];b=np.roll(a,-1,axis=-1)
    f=np.stack([a,b,b+3,a,b+3,a+3],-1).reshape(-1,3)
    col=hair[i]*[.62,1.,1.43,1.12][i]*rng.uniform(.71,1.42,(count,1))
    if i==3:col[rng.random(count)<.095]=[111.,100.,94.]
    np.savez(O/f'eyebrow{i}.npz',v=v.reshape(-1,3).astype('f'),f=f.astype('i'),c=np.repeat(col,24,axis=0))
    print('brow',i,count,len(f),flush=True)
if __name__=='__main__':
    for i in range(4):brow(i)
    textures(close=True)
