"""Transfer the evaluated native poses, not sprite coordinates, to Blender."""
from publish import *
from collections import defaultdict
tracks=defaultdict(list)
def keep(k,i,m,meta):
    tr=np.eye(4)
    p=meta['prop']
    if p:
        tr[:3,:3]=A(p[3:]).reshape(3,3);tr[:3,3]=p[:3]
    else:tr[:3,3]=[0,0,-10]
    assert len(tracks[k])==i
    tracks[k].append(np.concatenate([m,tr[None]]))
for w in ('pistol','smg10','huntingRifle','spear','classic','free'):
    for (key,i),(m,meta,*_) in record('Combat',w).items():
        if key=='react' and i==5:keep(key,4,np.load(O/'Combat-classic.npz')['34'][-1],dict(prop=None))
        keep(key,i,m,meta)
for key,(m,meta,*_) in pickle.load(open(O/'reactions.bin','rb'))[0].items():
    k,i=key.split(':');keep(k,int(i),m,meta)
np.savez_compressed(Path(os.environ['F'])/'controls.npz',**tracks)
for w in ('pistol','huntingRifle','spear','smg10'):
    np.savez(O/(w+'-mesh.npz'),*props.model(w,'Combat'))
