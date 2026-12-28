"""Track material contact on both boots, with a common map projection."""
from motion22 import *
from run10 import pivot,travel
from joints22 import stats
def sole_ids(q):
    rows=[]
    for j in (14,18):
        load=q.w[:,j]+q.w[:,j+1]
        rows.append(np.flatnonzero(load>.56))
    return rows
def sample(q,take):
    right,left=sole_ids(q)
    v=np.stack([x.apply(q).deform()[np.r_[right,left]] for x in take])
    return (v[:,:len(right)],v[:,len(right):])
def tread(shoes,loop=True):
    moves=[];tags=[]
    for i in range(len(shoes[0])-(not loop)):
        best=None
        for side,v in enumerate(shoes):
            a,b=v[i],v[(i+1)%len(v)]
            z=a[:,2]+b[:,2]
            near=z.argmin()
            region=z<z[near]+.003
            if best is None or z.min()<best[0]:
                best=(z.min(),side,np.median(a[region]-b[region],0))
        h,side,delta=best
        moves.append([h,*delta]);tags.append('RL'[side])
    return np.array(moves),tags
def anchor(q,clip):
    if clip=='classic/shift':return [1,17]
    if clip.endswith('Run'):return [0,20]
    return [0,8]
def observe(q,b):
    for k in ['classic/shift','pistol/Walk','huntingRifle/Walk','free/Run']:
        lo,hi=anchor(q,k);take=b[k][lo:hi]
        shoes=sample(q,take);moves,tags=tread(shoes)
        print(k,'stance R/L',''.join(tags), 'advance',np.rint(moves[:,2]*1000).astype('i').tolist(),'total',round(moves[:,2].sum(),3),flush=True)
        print('lateral',np.rint(moves[:,1]*1000).astype('i').tolist(),'floor',np.rint(1000*np.minimum(*[s[:,:,2].min(1) for s in shoes])).astype('i').tolist(),flush=True)
if __name__=='__main__':
    from controls22 import correct
    from cloth22 import install
    for n in sys.argv[1:]:
        if n=='parent':continue
        q=actor(n);b=unique(original(q))
        if 'parent' not in sys.argv:install(q);b=correct(q,b)
        observe(q,b)

def add_stride(q,b):
    from curves22 import interp
    # The feet in the full-body walking take already include authored half
    # steps. Reuse the alternate samples between each armed pair. Move all
    # upper joints and the prop by the same change at the lumbar junction.
    plain=b['classic/shift'][1:]
    if len(plain)==8:
        src=np.load(O/(q.name+'-classic.npz'))['11']
        half=[]
        for i,m in enumerate(src[1::2]):
            y=Key('free/Stride',i,m[:,:3,3].copy(),orth(m[:,:3,:3])@T(orth(q.zero[:,:3,:3])),['rest','rest'])
            half.append(y)
        b['free/Stride']=half
    else:half=plain[1::2]
    for w in ('pistol','huntingRifle','smg10','spear'):
        walk=b[w+'/Walk'];clip=w+'/Stride';out=b[clip]=[]
        for i,(a,z) in enumerate(zip(walk,walk[1:]+walk[:1])):
            x=interp(q,a,z,.5)
            x.k=clip;x.i=i
            y=half[i]
            shift=y.p[1]-x.p[1]
            x.offset(shift)
            x.p[0]=y.p[0];x.d[0]=y.d[0]
            x.p[12:]=y.p[12:];x.d[12:]=y.d[12:]
            out.append(x)
    return b

def cycle(b,w):
    if w=='free':
        keys=b['classic/shift'][1:]
        if len(keys)==16:return keys
    else:keys=b[w+'/Walk']
    return [f for pair in zip(keys,b[w+'/Stride'])for f in pair]
def coordinates(q,b):
    result={}
    for w in ('free','pistol','huntingRifle','smg10','spear'):
        take=cycle(b,w)
        shoes=sample(q,take)
        m,tags=tread(shoes)
        print(q.name,w,''.join(tags),np.rint(m[:,2]*1000).astype('i'),np.round(m[:,2].sum(),3),flush=True)
        assert min(m[:,2])>.028
        result[w]=np.r_[0,np.cumsum(m[:,2])].round(6).tolist()
    return result
