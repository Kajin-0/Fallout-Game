"""First corrective pass. Shared joint limits, planted leading heel, common
per-bearing rest marks diagnosed by correspondence.py before rendering.
"""
from fit03 import *
import fit03
from skeleton import controls as seed_controls
def mount():
    return read(HERE/'view_offsets.json')
def controls(i):
    s,l=seed_controls(i)
    for side,j in SIDES:
        timing=(i+(4 if j<0 else 0))%8
        # A bent forearm has only 12 degrees of carrying angle in Rig 02.
        s['in'+side]=10.5;l['in'+side]=[3.,2.,11.96]
        s['out'+side]=10;l['out'+side]=[4,3,20]
        l['turn'+side]=[9,-17.,17.]
        l['shrug'+side]=[5,-7,9]
        # Open the boot without yawing the same knee in the opposite direction.
        l['knee'+side]=[9,-9,26];l['toe'+side]=[6,-16,16]
        if timing==0:
            s['stride'+side]=-.106;s['lift'+side]=.052
            l['lift'+side]=[.018,.027,.09]
        if timing in [2,3,4,5]:
            s['lift'+side]=.0;l['lift'+side]=[.002,0,.00001]
        if timing==2:l['pitch'+side]=[8,6,22]
        if timing==6:l['pitch'+side]=[8,-54,-30]
    l['bank']=[2,-5,5]
    return s,l
def run(folder,out,work):
    work.mkdir(exist_ok=True)
    old=read(folder/'poses.json');old_views=fit03.VIEWS.copy()
    for k,shift in mount().items():fit03.VIEWS[HEAD.index(k),:2,3]+=shift
    fit03.controls=controls
    model=Pose(folder,out);vals={};logs={};predicted={};bare={}
    for i in (2,6,0,4,1,3,5,7):
        s,l=controls(i);cfg=old[str(i+1)].copy()
        for k,(sig,lo,hi) in l.items():cfg[k]=float(np.clip(cfg[k],lo,hi))
        new,log,_,m=model.fit(i,15,start=cfg)
        vals[str(i+1)]=new;logs[str(i+1)]=log;predicted.update(m)
        adj=fit03.VIEWS.copy();fit03.VIEWS[:]=old_views
        bare.update(model.contour(i,model.bones.solve(new)[0],False)[0]);fit03.VIEWS[:]=adj
    plate(out/'evidence/refined-stride.png',bare,predicted,['SE3','E3','W3','W1','NE7','NW3'])
    save(work/'poses.json',vals);save(out/'checks/refine.json',logs)
    print('means',*[round(np.mean([iou(mask(ref(k)[0]),v) for k,v in d.items()]),5) for d in (bare,predicted)])
if __name__=='__main__':run(*map(Path,sys.argv[1:4]))
