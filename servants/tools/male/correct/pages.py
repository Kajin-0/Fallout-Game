"""Register six-view renders and their projected occlusion masks together."""
from render import *
import banks, visibility as vis, replate, shutil, zlib, base64
from hashlib import sha256
aliases=['pistol223','plasmaPistol']
def compact(x):return json.dumps(x,separators=(',',':'))
def stencils(n,out,rects):
    if n not in ('Metal','Jacket','Leather','Combat'):return
    vis.skin=Rig(n);vis.flags=vis.material(vis.skin)
    if n=='Combat':
        from combat import plates
        plates(vis.skin)
    else:vis.skin.v=apply(vis.skin.v,np.load(Path(os.environ['R20'])/'review'/f'{n}-cpu.npz'))
    spans={};denied=0
    for key,(m,meta,ppm,cells,*_) in out.items():
        k,counts,tests=vis.part((key,m,meta,ppm,rects[key]))
        spans[k]=counts
        denied+=sum(a for a,b in tests)
    print('masks',n,len(spans),'protected',denied,flush=True)
    pickle.dump(spans,open(O/f'{n}-spans.bin','wb'))

def fixed(n):
    data=pickle.load(open(O/f'{n}-pistol.pkl','rb'))
    rects={};out={};banks.name=n
    for isrun in (False,True):
        kind='run-pistol' if isrun else 'pistol'
        page=Plates(kind)
        for (k,i),val in data.items():
            if k.endswith('/Run')!=isrun:continue
            m,meta,ppm,cells,err,gap=val
            rows=(runsets[n]['pistol'] if isrun else human[n][k])[i]
            page.store([z[:3] for z in cells],rows,kind)
            for r,c in zip(rows,cells):
                if len(r)>7:assert max(abs(A(r[7:9])-c[-1]))<.021
            key=k+':'+str(i)
            rects[key]=[[(roads if isrun else files)[r[0]][4:],*r[1:7]] for r in rows]
            out[key]=val
        assert not page.discard and page.border<40
        print(n,page.save(),flush=True)
    stencils(n,out,rects)

if __name__=='__main__':
    for n in sys.argv[1:]:fixed(n)
