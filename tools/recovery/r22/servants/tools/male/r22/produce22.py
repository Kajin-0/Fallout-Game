"""One sequential character bake. The temporary files provide a bounded
restart between evaluation and WebP packing. They are never shipped.
"""
import os,sys,time,zlib,pickle
from multiprocessing import get_context
from PIL import ImageFilter
from render22 import *
from composite22 import Actor
from library22 import load,stamp,stage

SHADE={'Prone','Supine','Pool','Forward','Back','RiseChest','RiseBack','Chest','Chunk'}
EMIT={(w,c,i):r for w,parts in {
    'smg10':{k:{1:.27,3:.264,5:.239}for k in ('Fire','FireHigh')},
    'huntingRifle':{k:{0:.32,2:.293,4:.317}for k in ('Fire','FireHigh')},
    'pistol':{'High':{3:.186},'Low':{2:.164}}}.items()for c,items in parts.items()for i,r in items.items()}

def path(n):
    out=O/('cells-'+n);out.mkdir(exist_ok=True)
    return out
def cellpath(n,x):
    return path(n)/(x.k.replace('/','_')+'_'+str(x.i)+'.bin')
def density(n):
    return 191.25 if n=='Vault' else 123. if n=='T51b' else 127.5
def world(n):return 123. if n=='T51b' else 127.5
def getcell(n,x):
    return pickle.loads(zlib.decompress(cellpath(n,x).read_bytes()))
def adapt(c,X,Y,w,h):
    im=c.img
    dx=X-c.ox;dy=Y-c.oy
    a,b,r,t=im.getchannel('A').point(lambda x:255 if x>8 else 0).getbbox()
    assert a+dx>0 and b+dy>0 and r+dx<w and t+dy<h,('clipped',a+dx,b+dy,r+dx,t+dy,w,h)
    c.img=im.crop((-dx,-dy,w-dx,h-dy))
    c.ox=X;c.oy=Y;c.center=(c.center[0]+dx,c.center[1]+dy)
    if c.restore:
        q,x,y=c.restore
        bounds=(max(0,-dx-x),max(0,-dy-y),min(q.width,w-x-dx),min(q.height,h-y-dy))
        if bounds[0]<bounds[2] and bounds[1]<bounds[3]:
            c.restore=q.crop(bounds),x+dx+bounds[0],y+dy+bounds[1]
        else:c.restore=()
    if c.erase[2]>0:
        m,n,r,t=c.erase
        c.erase=max(0,m+dx),max(0,n+dy),min(w,r+dx),min(h,t+dy)
    for a in c.near+[c.exposed]:
        if len(a):
            adj=a[:,:2].astype('i')+[dx,dy]
            assert np.all(adj>=0) and (adj[:,1]<h).all() and np.all(adj[:,0]+a[:,2]<=w),('shift',dx,dy,adj.min(0),adj.max(0),w,h)
            a[:,:2]=adj
    return c
def shade(x,r,reach):
    q=r.q;lit=reach>0
    # World origin is already ground-corrected. Preserve the authored
    # flight height, separation of wound and hand, and pool alignment.
    N=(1736 if q.name=='Vault' else 1296) if lit else 352
    dest=np.zeros((6,N,N,4),'uint8')
    rate=2 if lit else .58
    src=None
    if lit:
        head=q.landmarks()['head'];pos=q.notes['muzzle']
        axis=q.prop[2][:,1]
        a=f32([pos,axis,q.notes['grip'],head+axis*.064,q.p[6]])
        src=ptr(a)
    ppm=density(q.name) if lit else world(q.name)
    bake.lib.layer(ptr(r.v),len(r.v),ptr(r.f),len(r.f),r.preprop,ptr(r.cam),C.c_float(ppm*rate),N,ptr(dest),src,C.c_float(reach))
    out=[]
    for d,raw in enumerate(dest):
        im=Image.fromarray(raw)
        l,t,u,b=im.getchannel('A').getbbox()
        assert min(l,t,N-u,N-b)>3,(q.name,x.label,d,l,t,u,b)
        if lit:
            l=l//2*2-2;t=t//2*2-2;u=u//2*2+4;b=b//2*2+4
            im=im.crop((l,t,u,b)).resize(((u-l)//2,(b-t)//2),Image.Resampling.LANCZOS)
        else:
            l-=2;t-=2;u+=2;b+=2
            im=im.crop((l,t,u,b)).filter(ImageFilter.GaussianBlur(.83))
        step=2 if lit else 1
        out.append((im,(N//2-l)//step,(N//2-t)//step,world(q.name)/ppm if lit else round(1/rate,7)))
    return out
def evaluate(x):
    n=r.q.name
    out=cellpath(n,x)
    if out.exists():return x.label,out.stat().st_size
    shift=x.k=='classic/shift'
    ppm=(164 if n=='T51b' else 170) if shift else density(n)
    try:
        cells=r.cells(x,ppm=ppm)
        if shift:
            for c in cells:adapt(c,160,326,320,368)
        # Owner, palm and prop come from this very draw, never from a
        # second pose solve. The handoff and damage use the same rig.
        info=[];points=[]
        if r.q.prop is not None:
            w,p,D=r.q.prop
            v,f,k=r.item
            base,idx,col=weapons22.model(w)
            assert np.array_equal(idx,f) and np.array_equal(col,k)
            err=float(abs((v-p)@D-base).max());assert err<2.e-6
            points=[r.q.notes[t] for t in (('tip','butt') if w=='spear' else ('muzzle',))]
            item=dict(visual=weapons22.FAMILY[w],triangles=len(f),rigidError=err,hash=weapons22.fingerprints((base,f,k)),pos=x.prop.tolist())
        else:item=None
        for d,c in enumerate(cells):
            a=np.asarray(c.img)[:,:,3]
            assert np.sum(a>96)>1200
            assert max(a[[0,-1]].max(),a[:,[0,-1]].max())<70
            uv=np.ravel([r.proj[d]@t*world(n) for t in points]).round(4).tolist()
            info.append(dict(marks=uv,hand=c.handPx,weapon=c.weaponPx,skin=c.exposedPx,
                area=int(np.count_nonzero(a>96)),source=sha(np.asarray(c.img)),angle=c.angle))
        reach=EMIT.get((x.weapon,x.clip,x.i),0)
        layer=shade(x,r,reach) if reach or x.weapon=='body' and (x.clip in SHADE or x.clip[4:] in SHADE and x.clip.startswith('Link')) else []
        layerKind='lights' if reach else 'shadows'
        data=zlib.compress(pickle.dumps((cells,info,item,layer,layerKind),protocol=5),2)
        p=out.with_suffix('.wip');p.write_bytes(data);p.replace(out)
        return x.label,len(data)
    except Exception as e:
        print('failed',n,x.label,str(e),flush=True)
        raise
def stampfiles(q,b):
    src=Path(__file__).parent
    targets=[src/n for n in ['render22.py','composite22.py','pads22.py','weapons22.py','bank22.py','nod22.py','cloth22.py','produce22.py','receiver22.py','contact22.py']]
    targets.extend([src/'cuff22.py',src/'motion22.py',src/'live22.py',src/'fold22.py'])
    if hasattr(q.garment,'loft'):
        targets.extend([src/'trim22.py',src/'mass22.py',src/'seam22.py'])
    if hasattr(q.garment,'sling'):targets.append(src/'sling22.py')
    if getattr(q,'plate_frames','')=='jacket':targets.append(src/'weave22.py')
    if q.name=='Jacket':targets.append(src/'jacket22.py')
    if q.name=='Leather':targets.extend([src/'weave22.py',src/'socket22.py',src/'leather22.py'])
    targets.extend([src/'panel22.py',O/'panel22.so',src/'hinge22.py',
                    src.parent/'r14'/'profiles14.py',src/'feet22.py',
                    src/'balance22.py',src/'locks22.py',src/'anchor22.py'])
    if q.name!='T51b':targets.append(src/'exposure22.py')
    if q.name in ('Metal','Leather','Jacket'):targets.append(src/'neck22.py')
    if getattr(q,'plate_frames',None):targets.append(src/'gear22.py')
    if q.name in ('Vault','Metal'):targets.append(src/'seam22.py')
    # Track all actor fitting controls as well as the post-pose solver.
    # The immutable library protects the actual matrices and bind weights.
    targets.extend([src/name for name in ['controls22.py','registration22.py',
        'plant22.py','response22.py','impact22.py','staff22.py','coil22.py','arcs22.py',
        'landing22.py','seat22.py','curves22.py','ground22.py','collect22.py','ankle22.py']])
    targets+=[stage(q.name)/'library.npz',O/'plates.so',O/'pads22.so',O/'surface22.so',src.parent/'hands.py',src.parent/'props.py']
    return {p.name:stamp(p)for p in targets}
def build(n,cpu=4,filter_='.'):
    global r
    import re
    q,b=load(n)
    work=path(n);index=work/'recipe.json'
    token=stampfiles(q,b)
    if index.exists() and token!=read(index):raise RuntimeError('New recipe. Rotate this character cache before continuing.')
    save(index,token)
    r=Actor(q,side=1296)
    xs=[x for x in ordered(b) if re.search(filter_,x.label)]
    t=time.time();size=0
    with get_context('fork').Pool(cpu) as workers:
        for j,(label,cost)in enumerate(workers.imap_unordered(evaluate,xs,chunksize=2),1):
            size+=cost
            if j%36==0 or j==len(xs):print(n,j,len(xs),round(time.time()-t,2),round(size/2**20,1),label,flush=True)
if __name__=='__main__':
    build(sys.argv[1],int(sys.argv[2]),sys.argv[3] if len(sys.argv)>3 else '.')
