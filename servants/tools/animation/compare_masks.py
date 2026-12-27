"""Measure decoded silhouettes separately for original and remastered sources."""
import argparse
import json
from pathlib import Path
import time

import numpy as np
from banks_io import Runtime,HEADINGS
from body_motion import read_tracks
from catalog import pairing,R6_NAMES
from registered_views import Archive,VaultRegistration,alpha_mask,iou


def stats(data):
    out={}
    for field in ['original','remaster']:
        pairs=[r for r in data if r[field] is not None]
        if not pairs:
            continue
        a=np.array([r[field] for r in pairs])
        row=pairs[int(np.argmin(a))]
        out[field]=dict(n=len(a),median=float(np.median(a)),p05=float(np.percentile(a,5)),
                        minimum=float(a.min()),above_85=int((a>=.85).sum()),
                        worst=[row['key'],row['heading'],row['ref']])
    return out


def calculate(archive,servants,root,out):
    tic=time.monotonic()
    game=Runtime(servants)
    tracks=read_tracks(root/'masters')
    src=Archive(root/'reference',archive)
    reg=VaultRegistration(src,game,root/'masters')
    results=[];summary={}
    for key,clip in src.clips.items():
        track=tracks.get(key)
        if not track:
            continue
        indices,rule=pairing(key,clip['count'],len(track))
        rows=[]
        for i,j in enumerate(indices):
            if j is None:
                continue
            for d in range(6):
                old=reg.old(key,i,d)
                if old is None:
                    continue
                high=reg.remastered(key,i,d)
                candidate=game.cell('Vault',key,j,d)
                # Include long shafts, prone displacement and overscan.
                mask=lambda c,nearest=False:alpha_mask(c,100,(368,590),(736,898),nearest)
                target=mask(candidate)
                rem=mask(high) if high else None
                original=mask(old,True)
                rows.append(dict(key=key,ref=i,sample=j,heading=HEADINGS[d],
                                 original=iou(original,target),
                                 remaster=iou(rem,target) if high else None,
                                 source_agreement=iou(original,rem) if high else None))
        summary[key]=dict(mapping=rule,keys=indices,observed=clip['views'],
                          old=clip['original'],sheet=clip['remaster'],
                          historical_registration=clip['remaster'] in R6_NAMES,**stats(rows))
        results.extend(rows)
        print(key,len(rows),round(time.monotonic()-tic,2),flush=True)
    proof=dict(calibration=reg.report(),all=stats(results),clips=summary,
               by_heading={h:stats([r for r in results if r['heading']==h]) for h in HEADINGS},cells=results)
    out.write_text(json.dumps(proof,indent=1)+'\n')
    print(proof['all'],flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('archive','servants','root','out'):
        p.add_argument(name,type=Path)
    calculate(**vars(p.parse_args()))
