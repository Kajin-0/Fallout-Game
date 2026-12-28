"""Numerical inventory of uploaded walk, equip and idle art. Reads RGBA only.

Usage: python3 measure_sheets.py ROOT
ROOT is any folder containing all four source sheets, optionally in subfolders.
The walk phase check measures correspondence with the player's unarmed walk.
It estimates placement without transforming any art or inferring frame timing.
"""
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd, signal

DIRS = "NE E SE SW W NW".split()
ROOT = Path(sys.argv[1] if len(sys.argv)>1 else ".")
N8 = np.ones((3,3))
def locate(name):
    return next(iter(sorted(ROOT.rglob(name))))
def table(path,num):
    im = Image.open(path)
    a = np.asarray(im)[:,:,3]
    h,w = a.shape
    def capture(thr):
        labels,n = nd.label(a>=thr,structure=N8)
        areas = np.bincount(labels.ravel())[1:]
        bounds = nd.find_objects(labels)
        major = []
        for j,(yy,xx) in enumerate(bounds):
            if areas[j]>=10000:
                box = [xx.start,yy.start,xx.stop,yy.stop]
                major.append(((yy.start+yy.stop)*3//h,box,j+1))
        return labels,sorted(major),dict(major=len(major),
            other=n-len(major),otherPixels=int(areas[areas<10000].sum()))
    counts={}
    for thr in [1,16,48,128]:
        labels,components,counts[thr] = capture(thr)
    assert len(components)==num*6
    boxes = []
    masks = []
    clipped = {}
    for i,(j,(l,t,r,b),ident) in enumerate(components):
        assert j==i//num
        x,y=np.where(labels[t:b,l:r]==ident)[::-1]
        assert x.size>=10000
        mask=labels[t:b,l:r]==ident
        masks.append(mask)
        boxes.append([l,t,r,b])
        if b==h:
            clipped[DIRS[j]+str(1+i%num)]=int(mask[-1].sum())
        assert (t>0 or (i==6 and w==2048)) and l>0 and r<w
    out=dict(name=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
             size=[w,h],framesPerRow=num,bodyCount=6*num,alphaComponentCounts=counts,
             bottomEdgePixels=clipped,boxes=boxes)
    return out,masks
def compare(old,new):
    # For each candidate, one global scale. Translation by silhouette centres
    # plus a small integer-pixel adjustment found by cross-correlation.
    def raster(m,s):
        h,w=m.shape
        x0=0.5*w-65/s
        y0=0.5*h-90/s
        y,x=np.indices((180,130))
        a=nd.map_coordinates(m.astype(float),((y+.5)/s+y0-.5,(x+.5)/s+x0-.5),order=1,mode='grid-constant')>=.5
        assert (a[0,:].sum()+a[-1,:].sum()+a[:,0].sum()+a[:,-1].sum())==0
        return a
    prev=[raster(m,.5) for m in old]
    def matching(a,b):
        vv=signal.fftconvolve(a.astype(float),b[::-1,::-1].astype(float))
        intersection=np.rint(vv[179-8:179+9,129-8:129+9]).max()
        return intersection/(a.sum()+b.sum()-intersection)
    def scores(cur,phase):
        return [matching(prev[i//8*8+(i+phase)%8],m) for i,m in enumerate(cur)]
    shifts=[]
    for scale in [.99,1.,1.01,1.02,1.03,1.04,1.05]:
        comp=[raster(m,scale*.5) for m in new]
        shifts.append((np.mean(scores(comp,0)),scale))
    _,scale=max(shifts)
    comp=[raster(m,.5*scale) for m in new]
    s=np.array([scores(comp,i) for i in range(8)])
    return dict(method="Binary masks at half resolution, 8-neighbour alpha >=128. One sheet scale fitted on corresponding poses, XY within 8 comparison pixels around mask box centre. Scores measure pose correspondence only.",
                relativeScale=scale,meanIoUByCyclicShift=np.round(s.mean(axis=1),4).tolist(),
                samePhaseBest=int((s.argmax(axis=0)==0).sum()),samePhaseByRow=np.round(s[0].reshape(6,8).mean(axis=1),4).tolist())
sheets={}
for anim,num in [('Equip',6),('Idle',9),('Walk',8)]:
    path=locate('Male_T51b_Pistol_'+anim+'.*')
    sheets[anim],masks=table(path,num)
old,baseline=table(locate('Male_t51b_walk_trans*.png'),8)
phase=compare(baseline,masks)
phase['baselineSHA256']=old['sha256']
report=dict(rowOrder=DIRS,order="Rows top to bottom then frames left to right. Labels count from 1. Headings follow the supplied unarmed walk.",
    boxConvention="Source pixels [x0,y0,x1,y1). Tight bounds of the largest 8-connected alpha >=128 component per figure. Bounds locate poses, not pivots. Use the source alpha with padding for art.",
    caution=["Faint coverage bridges the first two idle rows at poses 5 through 7. Keep these frames separate when extracting edges.",
            "The final idle row and second equip pose in the final row touch the canvas bottom. Their visible boot bounds are incomplete evidence for floor contact.",
            "Idle includes a lifted arm across the visor. Use neutral frames for helmet measurements. Overlapping forearms and hidden joints are uncertain.",
            "No timing or pivot metadata is encoded here. Movement correspondence cannot establish timing."],
    walkCheck=phase,sheets=sheets)
path=Path(__file__).with_name("other-sheets.json")
path.write_text(json.dumps(report,separators=(',',':'))+'\n')
print(phase)
for key,entry in sheets.items():
    print(key,entry['bodyCount'],entry['bottomEdgePixels'])
