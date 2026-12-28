"""Common posed heads. Cache colour and camera depth, independently of garment.
One cache entry can be reused only within 0.12 degrees of the registered rotation.
"""
from faces22 import *
from nod22 import reach,pitch,JOINT
from motion22 import basis,ordered,save
from scipy.spatial import cKDTree
import hashlib, time, multiprocessing
from scipy.ndimage import maximum_filter, distance_transform_edt
H=80
PPM=220
AA=3
VIEW_CUTOFF=np.radians(.12)*np.sqrt(2)
def cache_dir():
    a=O/'heads'
    a.mkdir(exist_ok=True)
    return a
def directions(q,x):
    cam,p=basis(x.elev)
    world=np.concatenate([p,cam[:,None,:]],1)
    t=x.matrix(q)[3]@q.bind[3]
    return world,world@t[:3,:3],t
def register(q,bank):
    folder=cache_dir()
    old=folder/'views.npy'
    poses=ordered(bank)
    matrices=[directions(q,x)[1] for x in poses]
    angles=np.concatenate(matrices).reshape(-1,9)
    assert abs(np.linalg.det(angles.reshape(-1,3,3))+1).max()<1.e-5
    # A common camera can be reused only if the additional cervical
    # articulation for each of the four identities also agrees.
    tilt=folder/'nod.npy'
    turns=np.repeat(np.array([reach(q.name,x)for x in poses]),6,axis=0)
    angles=np.c_[angles,turns]
    repo=[]
    if old.exists():
        v=np.load(old).reshape(-1,9)
        a=np.load(tilt) if tilt.exists() else np.zeros((len(v),4))
        repo=list(np.c_[v,a])
    # Exact order on disk makes incremental restarts deterministic.
    tree=cKDTree(np.array(repo)) if repo else None
    n=len(repo)
    ix=[]
    d0=time.time()
    for m in angles:
        nearest=len(repo)
        if tree is not None:
            d,j=tree.query(m)
            if d<VIEW_CUTOFF:nearest=int(j)
        if nearest==len(repo) and len(repo)>n:
            d=np.linalg.norm(np.array(repo[n:])-m,axis=1)
            if d.min()<VIEW_CUTOFF:nearest=n+int(d.argmin())
        if nearest==len(repo):
            repo.append(m.copy())
            if len(repo)-n>=164:tree=cKDTree(np.array(repo));n=len(repo)
        ix.append(nearest)
    repo=np.asarray(repo)
    error=np.linalg.norm(repo[ix]-angles,axis=1)
    assert error.max()<VIEW_CUTOFF
    ids={x.label:list(map(int,r))for x,r in zip(poses,np.asarray(ix).reshape(-1,6))}
    print('registered',q.name,len(repo),len(ix),'worst deg',np.degrees(error.max()/np.sqrt(2)),round(time.time()-d0,1),flush=True)
    np.save(tilt,repo[:,9:])
    np.save(old,repo[:,:9].reshape(-1,3,3))
    save(folder/(q.name+'.json'),ids)
    return ids
def head(i):
    if i==4:
        src=np.load(O/'vault-detail.npz')
        v,f,tex=src['v'],src['f'],src['uv']
        use=(v[:,2]>1.54)&(abs(v[:,0])<.116)
        code=np.array(Image.open(O/'vault-material.png'))
        t=tex.mean(1)
        m=code[np.clip((4096*(1-t[:,1])).astype(int),0,4095),np.clip((4096*t[:,0]).astype(int),0,4095)]
        keep=use[f].all(1)&((v[f].mean(1)[:,2]>1.593)|np.isin(m,[40,70]))
        # No collar polygons in the all-outfit cut. Gauge follows the
        # reference neckline to leave the chin intact on downward looks.
        centers=v[f].mean(1)
        keep&=centers[:,2]>(1.562-.30*np.clip(centers[:,1],-.098,.045))
        f=np.cumsum(use)[f[keep]]-1
        a=v[use];tex=tex[keep]
        file=O/'vault-tone.png'
        locks=['roots.npz']
    else:
        a=np.load(O/f'face{i}.npy')
        file=O/f'tone{i}.png'
        locks=[f'root{i}-{q}.npz'for q in range(2)]
        f=faces;tex=uv
    vs=[a];fs=[f];cs=[np.zeros((len(f),3),'f')]
    for label in locks:
        data=np.load(O/label)
        p,tri,color=data['v'],data['f'],data['c']
        fs.append(tri+sum(map(len,vs)));cs.append(color);vs.append(p)
    pixels=Image.open(file).convert('RGBA')
    return meshprep(np.vstack(vs)-pivot,np.vstack(fs),tex,pixels,np.vstack(cs))
def render(part,angle,tilt=0.):
    if tilt:
        # Rigid transform of points *and* normals about the skull socket
        # before rasterizing colour, shadows, depth and foreground masks.
        v,n,*other=part
        p=JOINT-np.asarray(pivot)
        R=pitch(tilt)
        part=(np.ascontiguousarray((v-p)@R.T+p,'f'),np.ascontiguousarray(n@R.T,'f'),*other)
    a,d=draw(part,angle,PPM*AA,H*AA,H*AA,style=4 if len(part[3])!=len(uv) else 3)
    b=Image.fromarray(a).resize((H,H),Image.Resampling.LANCZOS)
    color=np.asarray(b)
    z=d.reshape(H,AA,H,AA).max((1,3))
    # Recover depth at partially covered antialiased samples, in millimetres.
    z=np.where((z<-.3)&(color[:,:,3]>5),maximum_filter(z,size=3),z)
    z=np.rint(np.maximum(z,-1.)*1000).astype('<i2')
    assert not np.any(color[[0,-1],:,3]>25) and not np.any(color[:,[0,-1],3]>25)
    return np.dstack([color,z.view('uint8').reshape(H,H,2)])
def readhead(i):
    path=cache_dir()/f'head{i}.data'
    return np.memmap(path,mode='r',dtype='uint8').reshape(-1,H,H,6)
def split(view):
    return Image.fromarray(view[:,:,:4]),np.ascontiguousarray(view[:,:,4:]).view('<i2').reshape(H,H)*.001
def key_sum(i):
    paths=['vault-detail.npz','vault-tone.png','vault-material.png','roots.npz'] if i==4 else [f'face{i}.npy',f'tone{i}.png',f'root{i}-0.npz',f'root{i}-1.npz']
    h=hashlib.sha256()
    h.update(f'{H},{PPM},{AA}'.encode())
    for p in paths+['portrait.so']:
        with open(O/p,'rb') as g:
            for b in iter(lambda:g.read(1024*1024),b''):h.update(b)
    return h.hexdigest()
def bake(i):
    folder=cache_dir()
    path=folder/f'head{i}.data';record=folder/f'head{i}.txt'
    stamp=key_sum(i)
    start=0
    angles=np.load(folder/'views.npy')
    lean=np.load(folder/'nod.npy')[:,i] if i<4 else np.zeros(len(angles))
    if path.exists() and record.exists():
        expected,n=record.read_text().split()
        if expected==stamp:start=int(n)
    if start==len(angles):return
    n=len(angles)
    data=np.memmap(path,mode='r+' if path.exists() else 'w+',dtype='uint8',shape=(n,H,H,6))
    part=head(i)
    began=time.time()
    print(i,'views',start,n,'triangles',len(part[2]),flush=True)
    for j in range(start,n):
        data[j]=render(part,angles[j],lean[j])
        if j%120==119 or j==n-1:
            data.flush()
            record.write_text(stamp+' '+str(j+1))
            print('bank',i,j+1,'of',n,'wall',round(time.time()-began,2),flush=True)
def preview():
    tiles=[];rows=[]
    for i in [4,0,1,2,3]:
        t=time.time()
        part=head(i)
        x=time.time()
        for d in [30,90,150,210,270,330]:
            p=render(part,cam(d,22.5))
            a,_=split(p);tiles.append(a)
        print(i,len(part[2]),'load',round(x-t,2),'per view',round((time.time()-x)/6,3),flush=True)
        del part
    board(tiles,6).resize((1440,1200),Image.Resampling.NEAREST).save(O/'rotations.png')
def build(q,b,workers=4):
    ids=register(q,b)
    with multiprocessing.get_context('fork').Pool(workers) as pool:pool.map(bake,[1,3,2,0,4])
    return ids
if __name__=='__main__':
    if sys.argv[1]=='preview':preview()
    else:
        from motion22 import actor,original,unique
        from cloth22 import install
        from controls22 import correct
        q=actor(sys.argv[1])
        b=unique(original(q))
        install(q);b=correct(q,b)
        build(q,b,int(sys.argv[2]) if len(sys.argv)>2 else 4)
