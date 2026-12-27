"""Whole-desk fixed-registration silhouette audit.

No fit, alignment, frame search or inference of hidden silhouettes. All origins,
durations and correspondences come from the local reference and motion indices.
A ratio describes the observed alpha masks, including held objects. Multi-layer
floor and shadow effects are intentionally separate from the body measurement.
"""
from argparse import ArgumentParser
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
from time import monotonic
import hashlib
import json

import numpy as np
from PIL import Image
from banks_io import HEADINGS
from review_io import Reader


def rect(im,u,v,unit,pixel):
    s=100/unit
    x,y=round(368-u*s)-368,round(590-v*s)-590
    w,h=round(im.width*s),round(im.height*s)
    mode=Image.Resampling.NEAREST if pixel else Image.Resampling.BILINEAR
    alpha=np.asarray(im.getchannel('A').resize((w,h),mode))>105
    if not alpha.any():return None
    return x,y,x+w,y+h,alpha,int(alpha.sum())


def overlap(a,b):
    if a is None or b is None:return None
    x,y=max(a[0],b[0]),max(a[1],b[1])
    r,s=min(a[2],b[2]),min(a[3],b[3])
    if x>=r or y>=s:return 0.
    def cut(c):return c[4][y-c[1]:s-c[1],x-c[0]:r-c[0]]
    cross=int(np.count_nonzero(cut(a)&cut(b)))
    return cross/(a[5]+b[5]-cross)


def dist(samples):
    if not samples:return None
    a=np.array([v[0] for v in samples])
    i=int(a.argmin())
    q=[float(v) for v in np.percentile(a,[5,50,95])]
    return dict(n=len(a),median=q[1],p05=q[0],p95=q[2],worst=samples[i][1],
                minimum=float(a[i]),above_85=int((a>=.85).sum()))


def stats(rows):
    out={}
    for k in ['pre','new','agreement','temporal']:
        data=dist([(t[k],[t['key'],t['i'],HEADINGS[t['d']]]) for t in rows if t.get(k) is not None])
        if data:out[k]=data
    both=[t['new']-t['pre'] for t in rows if t.get('new') is not None and t.get('pre') is not None]
    if both:
        out['paired']={'n':len(both),'up':sum(d>0 for d in both),'same':sum(d==0 for d in both),
                       'down':sum(d<0 for d in both),'median_delta':float(np.median(both))}
    return out


def assess(root,dest):
    db=Reader(root)
    dest.mkdir(parents=True,exist_ok=True)
    tic=monotonic()
    # Cache relative to the inspected rectangles. Keep a small working set
    # so old originals and high resolution remasters can coexist.
    @lru_cache(680)
    def read(first,pixel):
        return rect(*db.frame(first),pixel)
    def silhouette(row,i,d,pixel=False):
        if not row or not row[i] or not row[i][d]:return None
        cell=row[i][d]
        if len(cell)>11 and cell[11]!=1:raise ValueError('Separate the opacity layer before measuring')
        return read(tuple(cell[:8]),pixel)
    actors={}
    for a,pairs in db.refs.items():
        if not pairs:continue
        seen=set()
        samples=defaultdict(list)
        unique=defaultdict(list)
        clips={}
        for k,match in pairs.items():
            c=db.tracks[a,k]
            new=db.rows(a,k,'new')
            pre=db.rows(a,k,'pre')
            summary={}
            for lane in ['low','high']:
                old=match.get(lane)
                if not old:continue
                if len(old)!=len(new) or (pre and len(pre)!=len(new)):raise ValueError((a,k,lane))
                rows=[]
                missing=empty=0
                for d in range(6):
                    prev=None
                    for i,cols in enumerate(old):
                        if not cols or not cols[d]:
                            missing+=1
                            prev=None
                            continue
                        src=cols[d]
                        ref=silhouette(old,i,d,lane=='low')
                        cur=silhouette(new,i,d)
                        before=silhouette(pre,i,d)
                        if ref is None or cur is None:
                            empty+=1
                            prev=None
                            continue
                        other=silhouette(match.get('high'),i,d) if lane=='low' else None
                        address=tuple(src[:5])
                        id=(lane,address)
                        r=dict(key=k,d=d,i=i,source=src[:5],repeat=id in seen,
                               new=overlap(ref,cur),pre=overlap(ref,before),
                               temporal=overlap(cur,prev),agreement=overlap(ref,other))
                        rows.append(r)
                        if id not in seen:unique[lane].append(r)
                        seen.add(id)
                        prev=cur
                summary[lane]=dict(measured=stats(rows),missing=missing,empty=empty,
                     directions={h:stats([t for t in rows if t['d']==d]) for d,h in enumerate(HEADINGS)})
                samples[lane].extend(rows)
            clips[k]=dict(note=match['note'],status=c['status'],clocks=c['ms'],sources=summary)
        roll={}
        for lane,rows in samples.items():
            roll[lane]=dict(all=stats(rows),first_by_source_rect=stats(unique[lane]),
                       directions={h:stats([t for t in rows if t['d']==d]) for d,h in enumerate(HEADINGS)})
        actors[a]=roll
        content=dict(summary=roll,clips=clips,cells=samples)
        (dest/(a+'.json')).write_text(json.dumps(content,separators=(',',':'),allow_nan=False)+'\n')
        print(a,round(monotonic()-tic,2),len(clips),
              [(k,v['all'].get('new',{}).get('n'),round(v['all'].get('new',{}).get('median',-1),4))
               for k,v in roll.items()],flush=True)
        read.cache_clear()
        db.page.cache_clear()
    info=dict(index={f:hashlib.sha256((root/f).read_bytes()).hexdigest() for f in ('motion.js','references.js')},
        method='100 px/m, alpha >105, fixed projected origins, nearest neighbor for low, bilinear otherwise. No shadow or optional pool layer. Timing correspondence inherited from the inspector, headings inferred on the references. Missing cells excluded. Direction index in NE E SE SW W NW order.',
        cautions='All counts are exposures, including holds, aliases and comparison studies. First-by-source-rect is an address count in catalog order. Do not add those counts as independent performances. Pre is absent for novel studies. Temporal is consecutive silhouette IoU, not a motion score. Low agreement compares original and remaster. Comparisons with inferred scale or timing are diagnostic.',
        actors=actors)
    (dest/'index.json').write_text(json.dumps(info,indent=1,allow_nan=False)+'\n')


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('dest',type=Path)
    assess(**vars(p.parse_args()))
