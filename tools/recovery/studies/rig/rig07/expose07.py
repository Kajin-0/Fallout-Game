"""Deterministic transparent studio plates and travel passes."""
from pathlib import Path
import os,sys
home=Path(__file__).resolve().parent
sys.path.insert(0,str(home.parent/'rig06'))
from animate import *
dest,*jobs=sys.argv[sys.argv.index('--')+1:];dest=Path(dest)
walk=read(ROOT/'data/walk.json')
show('human')
def snap(d,path,n):
 view(d);render(dest/(path+'.png'),n)
for job in jobs:
 if job in ['study','clay','standing','detail']:
    act('01');gray=job=='clay';sc.view_layers[0].material_override=clay() if gray else None
    scale,n=dict(study=(2,14),standing=(1,20),clay=(1,20),detail=(4,28))[job]
    configure('human',scale)
    for d in ['SE','NW','W','SW','E','NE']:
        snap(d,job+'/'+d,n)
 elif job in ['walk','large','poses']:
    sc.view_layers[0].material_override=None
    act('10');configure(factor=2 if job=='large' else 1,custom=walk)
    for d in ['NW','SE','NE','SW','W','E']:
        for i in range(8):
            k=d+str(i+1)
            if job=='poses' and k not in ['SW4','NE4','NE2','NW3','NW6','NW8','W8','SE3']:continue
            set_frame(1+i*4);snap(d,job+'/'+k,20 if job!='poses' else 12)
 elif job=='travel':
    sc.view_layers[0].material_override=None
    act('12');configure(custom=walk)
    curve=index(find('12'))[ground,1]
    travel=[curve.evaluate(i+1) for i in range(169)]
    save(dest/'distance.json',travel)
    curve.mute=True;R['ground'].location=(0.,0.,0.);rig.update_tag()
    for i in range(169):
        if 64<=i<=136:continue
        set_frame(i+1)
        assert max(abs(a) for a in R['ground'].location)<1e-6
        snap('E','travel/%03d'%i,16)
 else:raise ValueError(job)
