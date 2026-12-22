"""Check prop buffers, local scale, all old ID aliases and the packed pixels."""
from pathlib import Path
import sys, json, hashlib
import numpy as np
from types import SimpleNamespace
from props import model,equipment
from rig import rot

def digest(buf):return hashlib.sha256(buf).hexdigest()
def encoded(value):return digest(json.dumps(value,separators=(',',':')).encode())
def signature(mesh):return digest(b''.join(np.ascontiguousarray(x).tobytes() for x in mesh))
def test():
    s=Path('engine/frames.js').read_text()
    def table(k):return json.JSONDecoder().raw_decode(s.split('const '+k+'=')[1])[0]
    sheets,frames,road,runs,lights=map(table,['humanSheets','humanFrames','runSheets','runCells','humanLayers'])
    approved=model('pistol')
    assert signature(approved)=='997f40a361a3419774fb318dac3a152ffe1e0429876942846a31de7304fa7630'
    assert len(approved[1])==1262
    p=np.array([.234,.619,1.31]);R=rot(23,-6,57)
    receipt={}
    for n in list(frames)+['City']:
        for alias in ['pistol','pistol223','plasmaPistol']:
            shape=model(alias,n)
            assert shape is approved
            v,f,c=equipment(SimpleNamespace(name=n,prop=(alias,p,R)))
            assert np.allclose((v-p)@R,approved[0],atol=1e-7)
            assert np.array_equal(f,approved[1]) and np.array_equal(c,approved[2])
        if n=='City':continue
        rows=[];pages=set()
        for index,table_ in [(sheets,frames[n]),(road,runs[n])]:
            for name,clip in table_.items():
                if name.split('/')[0]!='pistol':continue
                for j,key in enumerate(clip):
                    assert len(key)==6
                    for d,cell in enumerate(key):
                        path=index[cell[0]]
                        assert '/'+n+'-pistol-' in path or (name=='pistol/React' and path=='art/human/Combat-recovery-0.webp'),(name,path)
                        rows.append([name,j,d,path,*cell[1:]])
                        pages.add(path)
                        if name.endswith('/React'):continue
                        for alt in ['plasmaPistol','pistol223']:
                            r=table_[name.replace('pistol',alt)][j][d]
                            assert r[1:]==cell[1:] and index[r[0]]==path.replace('-pistol-','-'+alt+'-')
        assert len(rows)==6*(93+(12 if n=='Combat' else 0))
        for path in sorted(pages):
            sha=digest(Path(path).read_bytes())
            for alt in ['plasmaPistol','pistol223']:
                assert digest(Path(path.replace('-pistol-','-'+alt+'-')).read_bytes())==sha
        receipt[n]=dict(cells=len(rows),crops=encoded(rows),pixels={path:digest(Path(path).read_bytes()) for path in sorted(pages)},flash=encoded([lights[n]['lights']['pistol/'+k] for k in ['High:3','Low:2']]))
    print('canonical',signature(approved),'checks',sum(t['cells'] for t in receipt.values()))
    return receipt
if __name__=='__main__':
    result=test()
    path=Path(__file__).with_name('receipts.json')
    if sys.argv[1:]==['--register']:path.write_text(json.dumps(result,indent=2)+'\n')
    assert result==json.loads(path.read_text()),'Unexpected pistol page, crop or muzzle change'
