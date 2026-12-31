"""Rebake R16 takes into their exact original cells, including ground shadows."""
from atlas import *
import layers5
from run10 import run,gather,carries
from shape import apply,digest
from functools import lru_cache
from multiprocessing import get_context
import inspect
from scipy.spatial import cKDTree

base=Path(os.environ['W16'])/'servants'
src=(base/'engine/frames.js').read_text()
def load(k):
    return json.JSONDecoder().raw_decode(src.split('const '+k+'=')[1])[0]
human,runsets,layers,files,roads=map(load,('humanFrames','runCells','humanLayers','humanSheets','runSheets'))
logs=Path(os.environ['Q'])/'logs'
def capacity(name,bank):
    import shutil
    space=[shutil.disk_usage(p).free>>20 for p in [O,logs]]
    avail=int(next(t for t in Path('/proc/meminfo').read_text().splitlines() if t.startswith('MemAvailable:')).split()[1])>>10
    print('MiB scratch, persistent, available RAM',name,bank,space,avail,flush=True)
    assert space[0]>1150 and space[1]>250 and avail>4100

# The source floor can shift on bent or prone poses. Keep registration from the
# unedited performance. Only the original rendering function does the drawing.
def restore():
    code=inspect.getsource(Baker.render)
    import textwrap
    code=textwrap.dedent(code).replace('floor-=flight(q)','floor-=flight(q);self.drop=floor-self.lock;floor=self.lock')
    import bake
    ns=dict(vars(bake))
    exec(code,ns)
    return ns['render']
render_at=restore()
def configure(key):
    global name,rig,baker,raw,bones,runs,motion,variants
    name=key
    rig=Rig(name);baker=Baker(rig)
    raw=rig.v
    baker.fit=apply(raw,np.load(O/f'{key}-cpu-final.npz'))
    for k,v in [('faces',rig.faces),('uv',rig.uv),('weights',rig.w),('v',raw)]:
        assert np.array_equal(np.load(O/f'{key}-cpu.npz')[k],v)
    bones=dict(np.load(O/'prev'/(name+'-keys.npz')))
    motion=json.load(open(O/'prev'/(name+'-motion.json')))
    runs=dict(np.load(Path(os.environ['R10'])/'proof'/(name+'-run.npz')))
    # Freeze authored damaged variants BEFORE applying the field. Transfer
    # offsets only to exact surviving vertices, without recutting any surface.
    variants={}
    tree=cKDTree(raw)
    for sub in ['Entry','Chest','Chunk']:
        p=damage.make(rig,sub)
        ident={k:digest(v) for k,v in p.items() if k!='v'}
        dist,idx=tree.query(p['v'])
        dst=p['v'].copy()
        dst[dist==0]=baker.fit[idx[dist==0]]
        orig=digest(p['v']);p['v']=dst
        assert ident=={k:digest(v) for k,v in p.items() if k!='v'}
        variants[sub]=dict(frozen=ident,fromBind=orig,toBind=digest(dst))
        baker.variants[sub]=p
    (logs/f'{key}-variants.json').write_text(json.dumps(variants,indent=2))

def draw(bank,k,j):
    q=rig;b=baker
    w,act=k.split('/')
    if act=='Run':
        if j<20:run(q,j/2,w)
        else:gather(q,1 if j<22 else -1,j%2)
        b.lock=0.
        old=runs[w+'_mat'][j]
    else:
        if w=='body':play(q,act,j)
        else:weapon(q,w,act,j)
        b.lock=motion[k][j]['ground']
        old=bones[k][j]
    q.settle()
    m=q.matrices();m[:,2,3]-=b.lock
    err=float(abs(m-old).max())
    assert err<1e-5,(name,k,j,err)
    grip=max([0.]+[float(np.linalg.norm(q.sockets[id]-q.notes[t])) for id,t in [(5,'grip'),(9,'support')] if id in q.sockets and t in q.notes])
    prop=0.
    if q.prop:
        _,p,T=q.prop
        v=np.r_[p-[0,0,b.lock],T.ravel()]
        known=runs[w+'_props'][j] if act=='Run' else motion[k][j]['prop']
        prop=float(abs(v-known).max())
        assert prop<1e-5,(name,k,j,prop)
    q.v=b.fit
    try:views,marks,z=render_at(b)
    finally:q.v=raw
    out=[]
    for d,(im,x,y,p) in enumerate(views):
        if act!='Run':im=im.filter(ImageFilter.GaussianBlur(.39))
        out.append((im,x,y))
    return k,j,out,(err,grip,prop,float(b.drop))

def surfacejob(arg):return draw(*arg)
def align(im,x,y,a,h,ox,oy):
    if (x,y,*im.size)==(ox,oy,a,h):return im
    c=Image.new('RGBA',(a,h));c.paste(im,(ox-x,oy-y))
    return c
class Plates:
    def __init__(self,bank):
        self.sheets={};self.register={};self.bank=bank
        self.border=0;self.cells=0;self.discard=0;self.diff=0;self.sizes=0
    def store(self,views,row,bank):
        for d,((im,x,y),r) in enumerate(zip(views,row)):
            p,l,t,a,h,ox,oy=r[:7]
            path=(roads if bank.startswith('run-') else files)[p]
            assert name+'-' in path
            if path not in self.sheets:
                self.sheets[path]=Image.new('RGBA',Image.open(base/path).size)
            self.cells+=1
            self.sizes+=int((x,y,*im.size)!=(ox,oy,a,h))
            cell=align(im,x,y,a,h,ox,oy)
            alpha=np.asarray(cell)[:,:,3]
            edge=int(max(alpha[[0,-1]].max(),alpha[:,[0,-1]].max()))
            self.border=max(self.border,edge)
            self.discard+=int(np.asarray(im)[:,:,3].sum(dtype=np.int64)-alpha.sum(dtype=np.int64))
            token=(path,l,t)
            check=digest(cell.tobytes())
            if token in self.register:
                assert self.register[token]==check,(bank,d,token)
                continue
            self.register[token]=check
            self.sheets[path].paste(cell,(l,t))
    def save(self):
        for path,im in self.sheets.items():
            if self.bank.startswith('run-'):im.save(path,quality=89,method=4,alpha_quality=100)
            else:im.save(path,quality=87,method=3,alpha_quality=96)
            check=Image.open(path).convert('RGBA')
            assert check.size==Image.open(base/path).size==im.size
        return dict(cells=self.cells,unique=len(self.register),realigned=self.sizes,edge=self.border,discard=self.discard,files=list(self.sheets))
def dolayers(pack):
    class Wrapper:
        def __init__(self,q):self.ppm=baker.ppm
        def render(self,fn):
            loc=inspect.currentframe().f_back.f_locals
            path,j=loc['pose'].split(':')
            baker.lock=motion[path][int(j)]['ground']
            rig.v=baker.fit
            try:return render_at(baker,fn)
            finally:rig.v=raw
    def store(q,label,records):
        for rect,im,x,y,s in records:rect.extend([im,x,y])
    layers5.Rig=lambda name:rig
    layers5.Baker=Wrapper
    # Avoid writing a second table with binary cells embedded in it.
    code=inspect.getsource(layers5.bake_layers).split(" (O/(name+'-layers.json'")[0]
    ns=dict(vars(layers5),pack=store)
    exec(code+' return dict(lights=rows,shadows=shadows)\n',ns)
    allcells=ns['bake_layers'](name)
    for kind,part in allcells.items():
        assert part.keys()==layers[name][kind].keys()
        for key,cells in part.items():pack.store(cells,layers[name][kind][key],'layers')

def one(bank):
    capacity(name,bank)
    pack=Plates(bank)
    data={}
    if bank=='layers':dolayers(pack)
    else:
        if bank.startswith('run-'):
            if bank!='run-free':raise ValueError(bank)
            clips0={'free/Run':runsets[name]['free']}
        else:clips0={k:v for k,v in human[name].items() if k.startswith(bank+'/')}
        jobs=[(bank,k,j) for k,v in clips0.items() for j in range(len(v))]
        with get_context('fork').Pool(int(os.getenv('CORES','5'))) as workers:
            for k,j,views,stats in workers.imap(surfacejob,jobs):
                pack.store(views,clips0[k][j],bank)
                data[k+':'+str(j)]=stats
    stats=pack.save()
    stats['samples']=data
    (logs/f'{name}-{bank}-render.json').write_text(json.dumps(stats))
    print(bank,stats['cells'],stats['edge'],stats['discard'],round(time.time()-start,2),flush=True)
if __name__=='__main__':
    start=time.time()
    configure(sys.argv[1])
    for bank in sys.argv[2:] or [*weapons,'body',*['run-'+k for k in carries],'layers']:one(bank)
