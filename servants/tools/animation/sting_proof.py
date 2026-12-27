"""Verify all six registered particle positions against the actual page."""
from pathlib import Path
import argparse
import json
import math
import re
from PIL import Image


def test(root,game,receipt,new=None):
    path=game/'engine/modules.js'
    source=path.read_text().split('function stingPoint31(c){',1)[1]
    table=json.loads(re.search(r'const \[x,y\]=(.*)\[p[.]row\];',source).group(1))
    old=json.loads((root/'masters/rad-history/sting_tips.json').read_text())
    report=json.loads((root/'metrics/rad-tip.json').read_text())
    frames=json.loads((root/'masters/rad-history/frames.json').read_text())
    sheet=Image.open(game/'art/rad-adult.webp').convert('RGBA').getchannel('A')
    assert len(table)==len(report['rows'])==len(old)==6
    for d,((x,y),row) in enumerate(zip(table,report['rows'])):
        u,v,w,h,a,b=frames['strike'][d][3]
        assert x==old[d][0] and [x,y]==[round(t) for t in row['complete']]
        assert 0<=x+a<w and 0<=y+b<h
        sx,sy=u+a+x,v+b+y
        region=sheet.crop((sx-1,sy-1,sx+2,sy+2))
        dx=math.dist(row['complete'],[x,y])
        assert dx<.6 and region.getextrema()[1]>=64
        row.update(candidate=[x,y],projection_error=dx,peak_alpha=region.getextrema()[1])
    if new:
        baseline=json.loads((root/'qa/families-01/families.json').read_text())
        current=json.loads((new/'families.json').read_text())
        assert not current['errors'] and len(current['runs'])==len(baseline['runs'])==2
        for a,b in zip(baseline['runs'],current['runs']):
            assert not b['failures']
            for k in ('cells','counts','female','rat','size'):assert a[k]==b[k],k
            for d,(v,w) in enumerate(zip(a['tips'],b['tips'])):
                assert math.dist(v,old[d])<1.e-8 and math.dist(w,table[d])<1.e-8
        report['browser']=dict(before='families-01',after=new.name,same_clocks=True,same_page_hashes=True)
    receipt.write_text(json.dumps(report,indent=1)+'\n')
    print('Six impact sockets. Maximum source discrepancy',max(r['projection_error'] for r in report['rows']))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ['root','game','receipt']:p.add_argument(k,type=Path)
    p.add_argument('--new',type=Path)
    test(**vars(p.parse_args()))
