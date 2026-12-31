"""Reconstruct registered performances, render the complete depth-tested 3D scene."""
from banks import *
import transfer,pickle,props
from camera5 import elevation
from pathlib import Path

def load_actor(n):
    global q,b,raw,fit,poses,motion,runs,matched
    q=Rig(n);b=Baker(q)
    raw=q.v
    matched=n in transfer.CLEAR
    fit=apply(raw,np.load(Path(os.environ['R20'])/'review'/f'{n}-cpu.npz')) if matched and n!='Combat' else raw
    poses=dict(np.load(O/f'{n}-keys.npz'))
    if matched:poses.update(np.load(Path(os.environ['R'])/'review'/f'{n}-poses.npz'))
    motion=json.load(open(O/f'{n}-motion.json'))
    runs=dict(np.load(Path(os.environ['R10'])/'proof'/f'{n}-run.npz'))

def solve(k,i):
    w,a=k.split('/')
    q.v=raw
    if a=='Run':
        if i<20:run(q,i/2,w)
        else:gather(q,1 if i<22 else -1,i%2)
        b.lock=0.
        ref=runs[w+'_mat'][i]
    else:
        (transfer.apply if matched else weapon)(q,w,a,i)
        b.lock=motion[k][i]['ground']
        ref=poses[k][i]
    q.settle()
    m=q.matrices();m[:,2,3]-=b.lock
    err=float(abs(m-ref).max())
    assert err<1e-5,(q.name,k,i,err)
    q.v=fit
    return err

def capture(q,b):
    m=q.matrices();m[:,2,3]-=b.lock
    prop=None
    if q.prop:
        w,p,T=q.prop
        assert abs(np.linalg.det(T)-1)<1e-5
        prop=np.r_[p-[0,0,b.lock],T.ravel()].tolist()
    meta=dict(prop=prop,hands=[q.shapes[5],q.shapes[9]],elevation=elevation(q))
    gap=max([0.]+[float(np.linalg.norm(q.sockets[j]-q.notes[t])) for j,t in [(5,'grip'),(9,'mount')] if j in q.sockets and t in q.notes])
    return m,meta,gap

def bake(n,w):
    out={}
    clips=[(k,v) for k,v in human[n].items() if k.startswith(w+'/')]
    if w=='free':clips=[('free/Run',runsets[n]['free'])]
    for k,rows in clips:
        for i,row in enumerate(rows):
            err=solve(k,i)
            m,meta,gap=capture(q,b)
            cells,marks,floor=render_at(b)
            out[k,i]=(m,meta,b.ppm,[(im if k.endswith('/Run') else im.filter(ImageFilter.GaussianBlur(.39)),x,y,a.get('muzzle',[])) for im,x,y,a in cells],err,gap)
            for r,(_,x,y,a) in zip(row,cells):
                if len(r)>7:assert np.max(abs(A(r[7:9])-a['muzzle']))<.021,(k,i,r,a['muzzle'])
    pickle.dump(out,open(O/f'{n}-{w}.pkl','wb'),protocol=5)
    print(n,w,len(out),max(t[-2] for t in out.values()),max(t[-1] for t in out.values()),flush=True)

if __name__=='__main__':
    for n in sys.argv[1:]:
        load_actor(n);bake(n,'pistol')
