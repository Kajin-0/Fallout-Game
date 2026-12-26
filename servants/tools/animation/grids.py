"""Analyze fixed grids. All stored rectangles are half open in original pixels.

Row and column inference works on the whole block at once. A crop's opaque
bounds are diagnostics only. They must never change the origin of a pose.
"""
from hashlib import sha256
import json
from pathlib import Path
import time
import zipfile

import numpy as np
from PIL import Image

def grid_pitch(profile, exact=True, max_cols=48, min_width=11):
    """Prefer the repeating period with a clear inter-cell gap and occupied centres."""
    n=len(profile)
    amp=max(1.,profile.sum())
    options=[]
    for cols in range(1,min(max_cols,n//min_width)+1):
        if exact and n%cols: continue
        edges=np.rint(np.linspace(0,n,cols+1)).astype(int)
        # Score the first harmonic in cell coordinates, penalize cut bodies.
        x=(np.arange(n)+.5)*(cols/n)
        p=(profile@(-np.cos(2*np.pi*x)))/amp
        y=np.add.reduceat(profile,edges[:-1])/(amp/cols)
        crosses=(profile[edges[1:-1]]+profile[edges[1:-1]-1])/(2*amp/n)
        penalty=np.mean(np.minimum(crosses,1.0)) if cols>1 else 0.
        score=p-.16*penalty-.28*min(1.,float(y.std()))-.36*np.mean(y<.09)
        options.append((float(score),cols))
    return sorted(options,reverse=True) or [(-1.,1)]

def rects(box,rows,cols):
    x,y,r,b=box
    left=np.rint(np.linspace(x,r,cols+1)).astype(int)
    top=np.rint(np.linspace(y,b,rows+1)).astype(int)
    for j in range(rows):
        for i in range(cols):
            yield list(map(int,(left[i],top[j],left[i+1],top[j+1])))

def samples(pix,mask,box,rows,cols):
    counts=[]; duplicates=[]; blank=[]; hashes={}
    edges=[];digests=[]
    for i,(x,y,r,b) in enumerate(rects(box,rows,cols)):
        a=mask[y:b,x:r]
        area=int(a.sum())
        counts.append(area)
        if not area: blank.append(i)
        raw=pix[y:b,x:r].copy()
        raw[~a]=0
        sha=sha256(raw.tobytes()).hexdigest()
        digests.append(sha[:20])
        if area:
            if sha in hashes: duplicates.append([i,hashes[sha]])
            else: hashes[sha]=i
        if a.shape[0]>1 and a.shape[1]>1 and (a[-1].any() and b<box[3] or a[:,-1].any() and r<box[2]):
            edges.append(i)
    return dict(occupied=counts,blank=blank,exact_repeat=duplicates,boundary_contact=edges,sha256_80=digests)

def originals(archive,out,overrides=None):
    root=out/'old'
    inv=json.loads((out/'inventory.json').read_text())['entries']
    blocks=json.loads((root/'blocks.json').read_text())
    names=json.loads((root/'names.json').read_text())
    if overrides:overrides=json.loads(overrides.read_text())
    start=time.monotonic()
    with zipfile.ZipFile(archive) as z:
        for num,regions in blocks.items():
            with z.open(inv[int(num)]['member']) as f,Image.open(f) as im:
                p=np.array(im.getpalette()).reshape(-1,3)
                bg=(p[:,0]==p[:,2])&(p[:,1]==0)
                pix=np.array(im)
                mask=~bg[pix]
                ref=regions[0]['size'][1]/6
                for j,region in enumerate(regions):
                    box=region['box']
                    x,y,r,b=box
                    w,h=region['size']
                    key=f'{num}.{j}'
                    name=names[region['caption']]
                    if name=='Unlabelled' and (w,h)==(171,226):name='Target'
                    kind='sequence'
                    if name=='Target':
                        rows=cols=1;kind='target'
                    elif name.startswith('LayStill'):
                        rows,cols=1,6;kind='facing'
                    else:
                        rows=6 if h%6==0 and h>=2.9*ref else 1
                        cols=None
                    prof=mask[y:b,x:r].sum(0).astype(float)
                    ranking=grid_pitch(prof)
                    confidence=ranking[0][0]
                    if cols is None:cols=ranking[0][1]
                    if name=='Chopped' and rows==6 and cols==2:kind='wrap'
                    if overrides and key in overrides:
                        rows,cols,kind=overrides[key][:3]
                        if len(overrides[key])>3:name=overrides[key][3]
                    region.update(label=name,rows=rows,cols=cols,kind=kind,
                                  fit=round(confidence,4),alt=[(round(s,3),n) for s,n in ranking[:3]])
                    region.update(samples(pix,mask,box,rows,cols))
                del mask,pix
            print(num,len(regions),sum(g['rows']*g['cols'] for g in regions),flush=True)
    (root/'grids.json').write_text(json.dumps(blocks,separators=(',',':'))+'\n')
    print('seconds',time.monotonic()-start)
if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--overrides',type=Path)
    args=parser.parse_args()
    originals(args.archive,args.output,args.overrides)
