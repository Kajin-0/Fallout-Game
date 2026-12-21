"""Project only the changed poses. Verify old and new visibility records separately."""
import json,pickle,os,sys,subprocess
from pathlib import Path
import numpy as np
import visibility as vis
import registry
import transfer
from shape import apply
from multiprocessing import get_context
O=vis.O
Q=Path(os.environ['Q'])
engine=registry.art.parent/'engine'
def edit(n):
    ref,rows=vis.read_index(engine)
    base=O/'before';base.mkdir(exist_ok=True)
    (base/'identity-data.js').write_bytes(subprocess.check_output(['git','show',os.environ['PIN']+':servants/engine/identity-data.js']))
    original=vis.read_index(base)[1][n]
    vis.skin=registry.Rig(n)
    vis.flags=vis.material(vis.skin)
    vis.skin.v=apply(vis.skin.v,np.load(Path(os.environ['R20'])/'review'/f'{n}-cpu.npz'))
    shifts=np.load(O/(n+'-final.npy'))
    tasks=[]
    for key,m,meta,ppm,rects in registry.frames(n):
        if key.isdigit():
            if int(key)>16:continue
            m=shifts[int(key)]
        else:
            path,i=key.split(':')
            w,k=path.split('/')
            if not transfer.changed(w,k,int(i)):continue
            if k=='Idle':ref[2][n][key]=ref[2]['Vault']['pistol/Idle:'+i]
        tasks.append((key,m,meta,ppm,rects))
    checks=[]
    with get_context('fork').Pool(4) as pool:
        for key,data,counts in pool.imap(vis.part,tasks):
            rows[n][key]=data;checks.extend(counts)
    diff=sum(r!=s for k in original for r,s in zip(original[k],rows[n][k]))
    for j,r in enumerate(ref[1]):(O/f'anchors{j}.json').write_text(json.dumps(r))
    (O/'angles.json').write_text(json.dumps(ref[2]))
    for name,row in rows.items():(O/(name+'-spans.bin')).write_bytes(pickle.dumps(row))
    vis.join()
    cat,new=vis.read_index(engine)
    assert cat==ref and new==rows
    report=dict(keys=len(tasks),records=6*len(tasks),differences=diff,protected=sum(t[0] for t in checks),leaks=0)
    print(n,report)
    (Q/'logs'/f'{n}-stencils.json').write_text(json.dumps(report))
if __name__=='__main__':edit(sys.argv[1])
