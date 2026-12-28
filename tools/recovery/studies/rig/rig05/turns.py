"""Identical stage for both costumes, 1.5 degrees per exposure at 50 fps."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import *
def shoot(root,lo=0,hi=240):
 root.mkdir(exist_ok=True,parents=True)
 source=sha(bpy.data.filepath)
 settings=dict(stepDegrees=1.5,frames=240,start=30.,rate=50,unitPx=480,samples=18,source=source)
 job=root/'turn.json'
 if job.exists():assert settings==read(job)
 else:save(job,settings)
 configure('turnaround',3.)
 for look,take in [('suit','02'),('human','01')]:
    act(take);show(look)
    folder=root/look;folder.mkdir(exist_ok=True)
    # Render the permanent stills first. Use exactly those same frames
    # in the turn. All bearings include a non-empty alpha margin.
    for n in sorted(range(lo,hi),key=lambda i:(i%40!=0,i)):
        angle=30+1.5*n
        p=folder/('%03d.png'%n)
        stamp=p.with_suffix('.json')
        if p.exists() and stamp.exists() and read(stamp)['sha256']==sha(p):continue
        view(angle);render(p,settings['samples'])
        save(stamp,dict(look=look,frame=n,angle=angle,sha256=sha(p)))
if __name__=='__main__':
 a=sys.argv[sys.argv.index('--')+1:]
 shoot(Path(a[0]),*map(int,a[1:]))
