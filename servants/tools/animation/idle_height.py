"""Measure visible idle heights at the existing registrations, without fitting."""
from argparse import ArgumentParser
from pathlib import Path
import json

import numpy as np

from banks_io import HEADINGS
from review_io import Reader


def height(db, cell):
    image, _, _, ppm = db.frame(cell)
    bounds = image.getchannel('A').point(lambda v: 255 if v > 105 else 0).getbbox()
    if not bounds:
        return None
    h = bounds[3]-bounds[1]
    return dict(pixels=h,ppm=ppm,units=h/ppm)


def audit(db, a):
    if (a,'free/Idle') not in db.tracks:
        return dict(status='no registered idle in this set')
    result = dict(status='matched where present', directions={}, comparisons={})
    for kind in ('pre','new','low','high'):
        rows = db.rows(a,'free/Idle',kind)
        if not rows:
            continue
        for d, label in enumerate(HEADINGS):
            samples = [height(db,r[d]) for r in rows if r and r[d]]
            values = [s['units'] for s in samples if s]
            if not values:
                continue
            result['directions'].setdefault(label,{})[kind] = dict(samples=samples,
                    median=float(np.median(values)),minimum=min(values),maximum=max(values))
    for kind in ('pre','low','high'):
        errors = {}
        for label, data in result['directions'].items():
            if 'new' not in data or kind not in data:
                continue
            err = (data['new']['median']/data[kind]['median']-1.)*100
            errors[label]=float(err)
        if errors:
            worst=max(errors,key=lambda k:abs(errors[k]))
            result['comparisons'][kind]=dict(signed_pct=errors, max_abs=abs(errors[worst]),
                  median_abs=float(np.median(np.abs(list(errors.values())))),worst=worst,
                  within_one_percent_directions=sum(abs(x)<=1 for x in errors.values()))
    return result


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('inspector',type=Path)
    p.add_argument('output',type=Path)
    args=p.parse_args()
    db=Reader(args.inspector)
    result=dict(method='Median visible free/Idle height by heading. Body plate alpha > 105 excluding '
       'separate shadow and floor layers. Use stored pixels per metre and full cell coordinates. '
       'Historical art can include baked shadow pixels, posture differences or a scale derived '
       'from a walk. This is a registration diagnostic, separate from neutral source geometry.',
       actors={a:audit(db,a) for a in db.actors})
    args.output.write_text(json.dumps(result,indent=1,allow_nan=False)+'\n')
    for a,record in result['actors'].items():
        print(a,{k:round(v['max_abs'],3) for k,v in record.get('comparisons',{}).items()})
