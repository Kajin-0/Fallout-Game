"""Reproject the existing crop-local head and skin stencils on the fitted body."""
from masks import *
import pickle
from multiprocessing import get_context
from shape import apply
from pathlib import Path
from metal_check import decode
def readrows(s):
 return [json.loads(x.split('=',1)[1][:-1]) for x in s.splitlines() if x.startswith('const ')]
def compact(x):return json.dumps(x,separators=(',',':'))
def read_index(path):
 sources,rects,index,encoded=readrows((path/'identity-data.js').read_text())
 raw=zlib.decompress(base64.b64decode(encoded))
 starts=sorted({o for group in index.values() for row in group.values() for o in row[1::2]})
 limits=dict(zip(starts,starts[1:]+[len(raw)]))
 angles={n:{k:r[::2] for k,r in group.items()} for n,group in index.items()}
 data={n:{k:[raw[i:limits[i]] for i in r[1::2]] for k,r in group.items()} for n,group in index.items()}
 return [sources,rects,angles],data

from collections import defaultdict

base=Path(os.environ['W16'])/'servants/engine'
dest=Path(os.environ['Q'])/'logs'
def bind(name):
    q=Rig(name)
    # Material labels belong to the initial triangles, even if near a classifier limit.
    flags=material(q)
    q.v=apply(q.v,np.load(O/(name+'-cpu-final.npz')))
    return q,flags
def part(row):
    key,m,meta,ppm,rects=row
    data=[];tests=[]
    for d,(a,c,mask,own) in enumerate(project(skin,key,m,meta,ppm,rects,flags)):
        b=encode(mask,c,ppm)
        data.append(b)
        if skin.name=='Metal':
            lower=(own==8)&(a[:,:,3]>=100)
            assert not (lower&decode(b,lower.shape)).any()
            tests.append([int(lower.sum()),int(mask[-1].sum())])
    return key,data,tests

def build(name):
    global skin,flags
    skin,flags=bind(name)
    data={};counts=[]
    # Preserve serial bank order and limit resident page copies.
    groups=defaultdict(list)
    for r in frames(name):groups[r[4][0][0]].append(r)
    with get_context('fork').Pool(4) as pool:
        for rows in groups.values():
            for k,r,t in pool.imap(part,rows,chunksize=4):
                data[k]=r;counts.extend(t)
    ref=read_index(base)[1][name]
    assert ref.keys()==data.keys()
    assert all(r[:6]==s[:6] for k in ref for r,s in zip(ref[k],data[k]))
    diff=sum(r!=s for k in ref for r,s in zip(ref[k],data[k]))
    print('Reprojected',name,len(data),diff,'changed',np.sum(counts,axis=0),flush=True)
    (O/(name+'-spans.bin')).write_bytes(pickle.dumps({k:data[k] for k in ref}))
    (dest/(name+'-masks.json')).write_text(json.dumps(dict(keys=len(data),changed=diff,protected=sum(t[0] for t in counts))))
def publish():
    catalog,rows=read_index(base)
    for j,r in enumerate(catalog[1]):(O/f'anchors{j}.json').write_text(json.dumps(r))
    (O/'angles.json').write_text(json.dumps(catalog[2]))
    for n in ['Vault','Peasant']:(O/(n+'-spans.bin')).write_bytes(pickle.dumps(rows[n]))
    join()
    cat,b=read_index(art.parent/'engine')
    assert cat==catalog
    for n in rows:
        assert rows[n].keys()==b[n].keys()
        assert b[n]==pickle.loads((O/(n+'-spans.bin')).read_bytes())
    print('Verified unchanged head sources, rects, angle IDs, Vault and Peasant spans')
if __name__=='__main__':
    if sys.argv[1]=='join':publish()
    elif sys.argv[1]=='lower':
        import metal_check
        metal_check.Rig=lambda name:bind(name)[0]
        metal_check.audit(base/'identity-data.js')
    else:build(sys.argv[1])
