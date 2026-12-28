"""Measure only. Run with Python 3, Pillow, scipy and numpy beside the original sheets."""
from pathlib import Path
import numpy as np, json, hashlib
from PIL import Image
from scipy import ndimage as nd
root=Path(__file__).resolve().parent
rows='NE E SE SW W NW'.split()
report={'source':'User-supplied Vault 13 male reference sheets. Review only.',
'convention':'Inferred directions in project order. Boxes in source pixels [left, top, right exclusive, bottom exclusive]. Poses in sheet order. Neither timing nor world pivots are implied.',
'sheets':{}}
for f in [root/'Male_Default.webp',root/'Male_Default_Walk.webp']:
 a=np.asarray(Image.open(f)).astype(float)
 h,w,c=a.shape
 walk=c==4
 v=(a[:,:,3]>=128) if walk else np.max(abs(a-a[:,:20,:].mean(1)[:,None,:]),axis=2)>11
 labels,n=nd.label(v,np.ones((3,3)))
 coords=[(x.start,y.start,x.stop,y.stop) for y,x in nd.find_objects(labels) if y.stop-y.start>230]
 coords.sort(key=lambda t:((t[1]+t[3])*3//h,t[0]))
 m=8 if walk else 1
 assert len(coords)==m*6
 poses={r:coords[i*m:(i+1)*m] for i,r in enumerate(rows)}
 entry={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'dimensions':[w,h],
 'method':'8-connected components taller than 230 px. '+('Alpha >=128.' if walk else 'Max channel difference >11 from mean of first 20 pixels per scanline. Includes cast shadows. Use for framing only.'),
 'bounds':poses,'check_image_boundary':[r+str(i+1) for r,boxes in poses.items() for i,(l,t,x,y) in enumerate(boxes) if l==0 or t==0 or x==w or y==h]}
 if walk:
  entry['alpha_component_counts']={str(k):nd.label(a[:,:,3]>=k,np.ones((3,3)))[1] for k in [1,40,128]}
 report['sheets'][f.name]=entry
 print(f.name, entry['sha256'],entry['check_image_boundary'],entry.get('alpha_component_counts'))
 for r,boxes in poses.items():print(r,[x-l for l,t,x,y in boxes])
(root/'measurements.json').write_text(json.dumps(report,indent=2)+'\n')
