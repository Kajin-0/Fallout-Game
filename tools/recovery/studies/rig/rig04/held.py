"""Install A first. Preserve this exact action for both exposure rates."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
def hold(keys):
    poses={1+i*4:keys[str(i+1)] for i in range(8)}
    action=add_action('A • Walk / 8 poses at 80 ms',poses)
    action.use_frame_range=True;action.frame_start=1;action.frame_end=32
    action.use_cyclic=True
    for i,tag in enumerate(['Transfer R','Reach R','Heel R • 160 ms','Load R','Transfer L','Reach L','Heel L • 480 ms','Load L']):
        action.pose_markers.new('%02d • '%(i+1)+tag).frame=1+4*i
    return action
def shoot(out,targets,samples=18):
    configure('walk');act('A')
    poses={}
    for k in targets:
        d=k[:-1];i=int(k[-1]);set_frame(1+4*(i-1));view(d,True)
        m=geom()
        poses[k]=dict(joints={b.name:list(b.head) for b in R},deform=m.tolist())
        render(out/(k+'.png'),samples)
    save(out/'pose.json',poses)
if __name__=='__main__':
    folder,*targets=sys.argv[sys.argv.index('--')+1:];out=Path(folder).resolve();out.mkdir(exist_ok=True,parents=True)
    hold(read(out/'poses.json'));configure('walk');act('A');view('SE',True)
    store(out/'held.blend')
    if 'all' in targets:targets=[d+str(i+1) for d in dirs for i in range(8)]
    if targets:shoot(out/'plates',targets,int(os.environ.get('SAMPLES',18)))
