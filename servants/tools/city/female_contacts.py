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
(F/'contacts.json').write_text(json.dumps(out,indent=2))
