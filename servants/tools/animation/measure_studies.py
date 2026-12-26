"""Compare body silhouettes at the frozen original pivots, without overlays."""
import argparse
from functools import lru_cache
import json
from pathlib import Path

import numpy as np
from PIL import Image

from banks_io import HEADINGS
from compare_masks import stats
from registered_views import alpha_mask,iou
from review_io import Reader
from source_panes import indices


@lru_cache(1)
def page(path):
    with Image.open(path) as im:return im.convert('RGBA')


def mask(cell,nearest=False):
    return alpha_mask(cell,100,(368,590),(736,898),nearest)


def calculate(inspector,root,stages,out):
    db=Reader(inspector)
    sources=json.loads((inspector/'reference-index.json').read_text())
    aliases={'free/Survey':'free/Idle','smg10/Inspect':'smg10/Idle','spear/Cast':'spear/Throw',
             'smg10/Snap':'smg10/Single','huntingRifle/Draw':'huntingRifle/Equip'}
    results={}
    for stage in stages:
        directory=root/'bakes'/stage/'Vault'
        rows=[]
        summary={}
        for p in sorted(directory.glob('*.json')):
            take=json.loads(p.read_text())
            key=take['key']
            ref=aliases.get(key,key)
            if ref not in sources:continue
            source=sources[ref]
            art=page(directory/take['atlas']['file'])
            picks,rule=indices(ref,len(source['low']),len(take['frames']))
            first=len(rows)
            for j,i in enumerate(picks):
                if i is None:continue
                for d in range(6):
                    low=source['low'][i][d]
                    high=source['high'][i][d] if 'high' in source else None
                    if low is None:continue
                    c=take['frames'][j][d]
                    x,y,w,h=c['rect']
                    data=art.crop((x,y,x+w,y+h)),*c['origin'],c['ppm']
                    prior=mask(db.frame(low),True)
                    new=mask(data)
                    hd=mask(db.frame(high)) if high else None
                    rows.append(dict(key=key,heading=HEADINGS[d],ref=i,sample=j,
                            original=iou(prior,new),remaster=iou(hd,new) if high else None,
                            source_agreement=iou(prior,hd) if high else None))
            summary[key]=dict(mapping=rule,**stats(rows[first:]))
        result=dict(clips=summary,all=stats(rows),cells=rows,
                    directions={h:stats([r for r in rows if r['heading']==h]) for h in HEADINGS})
        results[stage]=result
        print(stage,result['all'],flush=True)
    common=None
    pairs={}
    for stage,r in results.items():
        pairs[stage]={(v['key'],v['ref'],v['heading']):v for v in r['cells']}
        common=set(pairs[stage]) if common is None else common&set(pairs[stage])
    comparison={}
    if len(stages)>1 and common:
        for version in ('original','remaster'):
            usable=sorted(k for k in common if all(pairs[s][k][version] is not None for s in stages))
            if not usable:continue
            values=np.array([[pairs[s][k][version] for k in usable] for s in stages])
            diff=values[-1]-values[0]
            comparison[version]=dict(pairs=len(usable),stages=stages,
                medians=np.median(values,axis=1).tolist(),up=int((diff>0).sum()),
                unchanged=int((diff==0).sum()),worse=int((diff<0).sum()),
                weakest_change=usable[int(diff.argmin())],best_change=usable[int(diff.argmax())])
    out.write_text(json.dumps(dict(stages=results,comparison=comparison,
        method='Original cell pivots and R6 remaster calibration. Six inferred headings. Fixed 100 px per metre. Includes carried props and omits shadow.'),indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('inspector','root','out'):p.add_argument(k,type=Path)
    p.add_argument('stages',nargs='+')
    calculate(**vars(p.parse_args()))
