"""Search between authoring keys for branch flips and unphysical wrist bends.
The browser uses individual plates. These samples test the solver itself.
"""
from library22 import load,save,Q,sys,angle,degrees,np,mag,T
from live22 import plain
from curves22 import interp
from joints22 import clips,stats
import os,re,gzip,json

def run(name):
    q,b=load(name)
    samples={};edges={}
    pattern=os.getenv('REG','.')
    steps=int(os.getenv('DIVIDE',8))
    grid=sorted(set([*np.linspace(0,1,steps+1),.49999,.50001]))
    for k,seq in clips(plain(b)):
        if not re.search(pattern,k):continue
        for x,z in zip(seq,seq[1:]):
            r=[x]+[interp(q,x,z,t)for t in grid[1:-1]]+[z]
            p=np.stack([y.p for y in r])
            d=np.stack([y.d for y in r])
            hand=d[:,[7,11]];fore=d[:,[6,10]]
            local=T(fore)@hand
            jump=degrees(local[1:]@T(local[:-1]))
            bend=angle(p[:,[7,11]]-p[:,[6,10]],-hand[:,:,:,2])
            label=x.label+'>'+z.label
            assert np.isfinite(jump).all() and np.isfinite(bend).all(),label
            for v,side in enumerate('RL'):
                for i,t in enumerate(grid[1:-1],1):
                    samples[f'{label}@{t:.5f}{side}']=[round(bend[i,v],4),round(jump[i-1,v],4)]
                j=grid.index(.49999)
                change=mag(p[j+2]-p[j])*1000
                edges[label+side]=[round(change[7+v*4],4),round(jump[j:j+2,v].sum(),4)]
    def summary(d,i):
        return stats([v[i]for v in d.values()],list(d))
    label=os.getenv('LABEL','final')
    report=dict(keys=len(edges)//2,interior=len(samples)//2,grid=grid,bend=summary(samples,0),local=summary(samples,1),
                switchMm=summary(edges,0),switchDeg=summary(edges,1))
    dest=Q/'logs'/f'arc-{name}-{label}'
    save(dest.with_suffix('.json'),report)
    with gzip.open(str(dest)+'.json.gz','wt')as f:json.dump([samples,edges],f)
    for k in ('bend','local','switchMm','switchDeg'):
        x=report[k];print(name,k,x['p95'],x['max'],x['at'],flush=True)

    # A discontinuous change of hand convention appears almost completely
    # inside the two 1e-5 steps at the center. A 2 m swing would account
    # for .04 mm of motion, and even a full turn for only .0072 degrees.
    # A palm bent past a right angle on this rig signals a branch error.
    assert report['switchDeg']['max']<.05,report['switchDeg']
    assert report['switchMm']['max']<.2,report['switchMm']
    assert report['bend']['max']<90.,report['bend']
if __name__=='__main__':
    for n in sys.argv[1:]:run(n)
