"""Independent visual check of paired body measurements on unchanged plates."""
from argparse import ArgumentParser
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from banks_io import HEADINGS
from contact_marks import observations
from lineup import registered
from reel import page, label, BAY, WASH, MINT, GOLD, PAPER, SOFT, STEEL, ROSE
from review_details import Gallery, panel

SETS = [
    ('Spear   /   Original positions', 'low', [('Vault','NE',2),('Vault','E',3),('Vault','SW',8)]),
    ('Spear   /   Remaster positions', 'high', [('Vault','NE',2),('Vault','W',3),('Vault','SW',8)]),
    ('Wipe   /   Upper body', 'low', [('Combat','SE',5),('Metal','SW',5),('Jacket','SE',5)])
]


def diagram(picks, record, height, scale, x, y):
    """Show the discrepancy away from the source images, using the same pivot."""
    tile = Image.new('RGB', (278, 165), BAY)
    ink = ImageDraw.Draw(tile)
    ink.line((0,y,277,y), WASH)
    ink.line((x,0,x,164), WASH)
    ink.line((x-4,y,x+4,y), STEEL)
    ink.line((x,y-4,x,y+4), STEEL)
    for j, info in record['errors'].items():
        q, conf = picks[j]
        u, v = np.array([x,y]) + q * scale
        a, b = np.array([u,v]) + np.asarray(info['signed_pct']) * (.01 * height * scale)
        if not (2 <= min(u,a) and max(u,a)<276 and 2<=min(v,b) and max(v,b)<163):
            raise ValueError('Landmark outside cell')
        ink.line((u,v,a,b), SOFT if conf == 1 else STEEL, width=1)
        ink.ellipse((u-3,v-3,u+3,v+3), outline=GOLD, fill=GOLD if conf==1 else BAY)
        ink.rectangle((a-2,b-2,a+2,b+2),fill=MINT)
    return tile


def draw(g, metrics, points, title, lane, examples):
    pic = page(title, 'BODY MARKS    /    '+('ORIGINAL' if lane=='low' else 'REMASTER'),
               'Gold  ·  observed         Mint  ·  projected')
    ink = ImageDraw.Draw(pic)
    for n, txt in enumerate(('SUPPLIED', 'PRE-A01', 'PRE-A01 ERROR', 'STUDY', 'STUDY ERROR')):
        label(ink,48+290*n,126,txt,15,[GOLD,PAPER,SOFT,PAPER,MINT][n],'mono')
    entries = []
    for j,(actor,view,i) in enumerate(examples):
        d = HEADINGS.index(view)
        data = metrics[actor,lane]
        k, t = data['action'], data['study_key']
        panes = dict(src=g.db.rows(actor,k,lane), control=g.db.rows(actor,k,'new'),
                     study=g.db.rows(actor,t,'new'))
        scale,x,y,bounds = registered(g.db,panes,278,165)
        top = 145 + 221*j
        for n, kind in [(0,'src'),(1,'control'),(3,'study')]:
            tx = 48 + 290*n
            ink.rectangle((tx,top,tx+277,top+164), fill=BAY)
            im = Image.new('RGBA',(278,165))
            g.db.paint(im,panes[kind][i][d],scale,x,y,False,kind=='src' and lane=='low')
            panel(pic,im,tx,top)
        seen = points[actor,k,lane,i,d]
        records = {}
        for role,n in [('control',2),('study',4)]:
            r, = [r for r in data[role]['results'] if r['heading']==view and r['source']==i]
            tile = diagram(seen,r,data['H'],scale,x,y)
            pic.paste(tile,(48+290*n,top))
            records[role] = r['rms']
        label(ink,48,top+189,f'{actor}   /   {t}   /   {view}   /   {i:02d}',18,PAPER,'strong',limit=607)
        s = f"{len(seen)} marks    /    RMS     Previous {records['control']:.2f}% H    /    Study {records['study']:.2f}% H"
        label(ink,1484,top+189,s,16,ROSE,'mono','rm',839)
        entries.append(dict(actor=actor,source=k,key=t,heading=view,index=i,pivot=[x,y],
                            scale=scale,extent=bounds,lane=lane,measurements=records))
    label(ink,48,830,'Fixed origins for each take. Open circles carry half weight. Hidden joints omitted. Heading and crossed-leg assignments may be uncertain.',16,SOFT,limit=1430)
    g.save(pic,title,entries)


def main(root):
    g = Gallery(root)
    g.index = json.loads((root/'evidence/all-details.json').read_text())[:17]
    assert len(g.index)==17
    metrics = json.loads((root/'metrics/paired-marks.json').read_text())['pairs']
    metrics = {(it['actor'],it['lane']):it for it in metrics}
    points = {(a,k,lane,i,d):v for a,k,lane,i,d,_,v in observations(g.db,root/'masters/marks')}
    for case in SETS:
        draw(g,metrics,points,*case)
    (root/'evidence/gallery.json').write_text(json.dumps(g.index,indent=1)+'\n')


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    main(p.parse_args().root)
