"""Audit load-bearing portions of the actual skinned boot soles in world pixels."""
import json
from pathlib import Path
import os
import numpy as np

O,F=(Path(os.environ[k]) for k in ('O','F'))
rig=np.load(O/'FemaleRig.npz')
v=np.load(O/'Source.npz')['v']
base=rig['base']
v=v@base[:3,:3].T+base[:3,3]
scale=148*.9*.94*153/284
stride=json.loads((F/'Original.json').read_text())['stride']
out={'worldPixelsPerUnit':scale,'strideWorldPx':scale*stride,'walk':[],'punch':[]}
for side,offset in [('R',0),('L',4)]:
    idx=list(rig['names']).index('boot.'+side)
    sole=(rig['weights'][idx]>1010)&(v[:,2]<.021)
    assert sole.sum()>100
    walk=[np.load(O/f'walk{i}.npy',mmap_mode='r')[sole] for i in range(8)]
    punch=[np.load(O/f'punch{i}.npy',mmap_mode='r')[sole] for i in range(9)]
    for clip,frames,start,end in [('walk',walk,2,6),('punch',punch,0,6)]:
        for i in range(start,end):
            frame=(i+(offset if clip=='walk' else 0))%len(frames)
            a=frames[frame]
            b=frames[(frame+1)%len(frames)]
            # Heel rolls onto the sole and toe peels off. Compare exactly the
            # same vertices within a narrow band of simultaneous floor contact.
            z=np.maximum(a[:,2],b[:,2])
            pad=z<z.min()+.003
            error=(b[pad,:2]-a[pad,:2]).mean(0)
            if clip=='walk':
                error[1]+=stride/8
            out[clip].append(dict(side=side,fromKey=frame,padVertices=int(pad.sum()),
                minHeightPx=float(z.min()*scale),driftPx=float(np.linalg.norm(error)*scale)))
    for p in walk+punch:
        assert p[:,2].min()>-.001
for clip in ('walk','punch'):
    peak=max(a['driftPx'] for a in out[clip])
    print(clip,len(out[clip]),peak)
    assert peak<.1
# Check the actual rest-to-pose matrices. A wrist should continue the
# forearm through the knuckles. Flipped bend normals indicate a pole swap.
out['arms']={}
for side in 'RL':
    def track(name):
        j=list(rig['names']).index(name+'.'+side)
        return (rig['punch'][:,j]@np.r_[rig['heads'][j],1])[:,:3]
    shoulder,elbow,wrist,knuckles=map(track,('upper','forearm','palm','fingers'))
    def normalize(v):
        return v/np.linalg.norm(v,axis=1,keepdims=True)
    def angle(a,b):
        return np.degrees(np.arccos(np.clip((a*b).sum(1),-1,1)))
    segments=[elbow-shoulder,wrist-elbow,knuckles-wrist]
    for segment in segments:
        assert np.ptp(np.linalg.norm(segment,axis=1))<1e-6
    upper,fore,hand=map(normalize,segments)
    bend=angle(upper,fore)
    assert bend.min()>10 and bend.max()<145
    normal=normalize(np.cross(upper,fore))
    turn=angle(normal[:-1],normal[1:])
    assert turn.max()<90 and angle(fore,hand).max()<1e-3
    out['arms'][side]=dict(bendDegrees=bend.tolist(),planeTurnDegrees=turn.tolist(),
                           reach=np.linalg.norm(knuckles-shoulder,axis=1).tolist())

(F/'contacts.json').write_text(json.dumps(out,indent=2))
