"""Evidence that a full build after later actor-specific fitting would render
the same source pixels and masking as each previously verified milestone.
No cached raw cells, no new on-disk bake and no URL substitutions.
"""
from library22 import *
from qa_material22 import Audit,REGIONS,report
from produce22 import Actor,EMIT,density,shade,adapt
from pages22 import runtime
import gzip,struct,time,re
from multiprocessing import get_context

def check(x):
    n=player.q.name
    r=spec[x.label]
    shift=x.k=='classic/shift'
    ppm=(164 if n=='T51b' else 170) if shift else density(n)
    cells=player.cells(x,ppm=ppm)
    assert len(cells)==6
    totals,_=materials.verify(x,cells)
    layers=False
    if 'layer'in r:
        extra=shade(x,player,EMIT.get((x.weapon,x.clip,x.i),0))
        masks=[sha(np.asarray(im)) for im,*_ in extra]
        assert masks==r['layer'],(n,x.label,'shading')
        layers=True
    hidden=0
    for d,c in enumerate(cells):
        if shift:adapt(c,160,326,320,368)
        before=r['views'][d]
        assert sha(np.asarray(c.img))==before['source'],(n,x.label,d,'image')
        assert [*c.img.size,c.ox,c.oy]==before['crop'][2:],(n,x.label,d,'pivot')
        assert c.handPx==before['hand'] and c.weaponPx==before['weapon'],(n,x.label,d,'owner')
        if n=='T51b':continue
        pose=str(runtime(n,x.k,x.i))
        a,p=info['masks'][pose][d*2:d*2+2]
        assert a==c.angle==before['angle'],(n,x.label,d,'head')
        under=struct.unpack_from('<7H',spans,p+14)
        if c.restore:
            im,l,t=c.restore
            assert [*im.size,l,t]==list(under[3:]),(n,x.label,d,'under')
            assert sha(np.asarray(im))==before['under']
            hidden+=1
        else:assert under==(0,)*7
        sample=c.span(under)
        assert spans[p:p+len(sample)]==sample,(n,x.label,d,'mask')
    return np.r_[6,hidden,6*layers,totals]
def replay(n,pattern='.',jobs=3):
    global player,spec,info,spans,materials
    start=time.time()
    q,b=prepare(n)
    path=stage(n)
    saved=np.load(path/'library.npz',allow_pickle=False)
    now=packed(q,b)
    for k,a in now.items():
        assert np.array_equal(a,saved[k]),(n,'motion',k)
    print(n,'same library',stamp(path/'library.npz'),flush=True)
    q,track0=load(n)
    player=Actor(q,side=1296)
    materials=Audit(player)
    info=read(path/'manifest.json')
    spec=json.load(gzip.open(path/'crops.json.gz'))
    spans=(path/'spans.bin').read_bytes()
    assert list(spec)==[x.label for x in ordered(b)]==[x.label for x in ordered(track0)]
    xs=[x for x in ordered(track0)if re.search(pattern,x.label)]
    totals=np.zeros(5+len(REGIONS),dtype=int)
    with get_context('fork').Pool(jobs)as pool:
        for i,y in enumerate(pool.imap_unordered(check,xs,chunksize=2),1):
            totals+=y
            if i%100==0 or i==len(xs):print(n,i,len(xs),totals,round(time.time()-start,1),flush=True)
    if pattern=='.':
        save(Q/f'logs/replay-{n}.json',dict(actor=n,keys=len(xs),library=stamp(path/'library.npz'),
             manifest=stamp(path/'manifest.json'),crops=stamp(path/'crops.json.gz'),
             material=report(totals[3:]),protectedInTint=0,
             views=int(totals[0]),restores=int(totals[1]),shading=int(totals[2]),seconds=round(time.time()-start,2)))
if __name__=='__main__':
    for n in sys.argv[1:]:
        replay(n,os.environ.get('REPLAY','.'),int(os.environ.get('WORKERS',3)))
