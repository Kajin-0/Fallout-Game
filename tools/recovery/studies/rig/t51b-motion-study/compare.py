"""Read-only silhouette comparison. Reproduce the Rig 01 target classification and
registration numerically, compare the directly rendered alpha at a common scale.
No per-pose fit or best-frame substitution.
"""
import json
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage as nd
sheet=np.array(Image.open('references/walk-detail.webp')).astype(int)
Y,X=np.indices((272,320))+.5
def original(j,i):
 x=round(52.875+105.4*i)-52
 y=round(147.5*j)
 v=np.zeros((148,104,3),int)
 clip=sheet[y:y+148,x:x+104,:3]
 v[:len(clip),:clip.shape[1]]=clip
 src=(v[:,:,1]>46)&(v[:,:,0]-v[:,:,1]<50)
 labels,count=nd.label(nd.binary_closing(src,iterations=1))
 keep=np.bincount(labels.ravel())>31
 keep[0]=False
 src=nd.binary_fill_holes(keep[labels])
 return nd.map_coordinates(src.astype(float),((Y-245)*137/202+133.5,(X-160)*137/202+51.5),order=1,mode='grid-constant')>=.5
def rendered(d,i):
 a=np.asarray(Image.open(f'plates/{d}-{i*4:02d}.png'))[:,:,3]
 return nd.map_coordinates(a.astype(float),(Y*1.25-.5,X*1.25-.5),order=1)>=127.5
groups={}
for j,d in enumerate('NE E SE SW W NW'.split()):
 row=[]
 for i in range(8):
  if not Path(f'plates/{d}-{i*4:02d}.png').exists():break
  x=original(j,i)
  q=rendered(d,i)
  row.append(round(float((x&q).sum()/(x|q).sum()),5))
 if len(row)==8: groups[d]=row
scores=[(value,d+str(i+1))for d,group in groups.items()for i,value in enumerate(group)]
print(json.dumps(dict(n=len(scores),mean=round(sum(x[0]for x in scores)/len(scores),5),worst=min(scores),best=max(scores),perPose=groups,method='Fixed camera, floor marks, original 104 x 148 cells, 202/137 target scale and 320 x 272 evaluation. Rig 01 component rules. Bilinear mask sampling. No frame-specific shift, remap or zoom.'),indent=1))
