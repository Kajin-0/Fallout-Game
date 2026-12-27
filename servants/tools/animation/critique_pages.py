"""Adversarial review. Each example uses one view registration for the entire take."""
from argparse import ArgumentParser
import json
from pathlib import Path
from PIL import Image,ImageDraw
from banks_io import HEADINGS
from reel import page,label,SOFT,STEEL,BAY,WASH,MINT,GOLD,PAPER,ROSE
from review_details import Gallery,overlay,panel
from lineup import registered
from comparison_audit import rect,overlap


SECTIONS=[
    ('Vault   /   Outliers',[
      ('Vault','free/Walk','low'),('Vault','pistol/Idle','high'),('Vault','knife/Thrust','low')]),
    ('Floor and fragments',[
      ('Vault','body/Ripped','low'),('Vault','body/Explode','high'),('Vault','body/Prone','low')]),
    ('Armor   /   Difficult angles',[
      ('Combat','spear/Cast','low'),('Metal','free/Kick','low'),('Jacket','free/Kick','low')]),
    ('Other silhouettes',[
      ('Peasant','free/Pace','high'),('VaultFemale','free/Punch','high'),('VaultFemale','free/Hit2','low')]),
    ('Small bodies',[
      ('Rat','free/Dodge','low'),('Rat','free/Hit','high'),('Dog','free/Lunge','low')]),
    ('Creature contact',[
      ('Gecko','free/Claw','high'),('Gecko','body/Back','low'),('Radscorpion','free/Strike','high')]),
    ('High overlap   /   Local examples',[
      ('Peasant','free/Walk','high'),('Enclave','free/Walk','low'),('Vault','free/Walk','high')])
]


def make(g,title,cases,high=False):
    sheet=page(title,('BEST' if high else 'LOWEST')+'   /   EACH SELECTED TAKE',
            'Gold  ·  source only      Mint  ·  actor only      Slate  ·  both')
    ink=ImageDraw.Draw(sheet)
    for j,name in enumerate(['ORIGINAL','REMASTER','PRE-A01','A01','OVERLAP']):
        label(ink,48+j*290,126,name,15,[PAPER,SOFT,GOLD,MINT,SOFT][j],'mono')
    desc=[]
    for j,(actor,key,target) in enumerate(cases):
        source=json.loads((g.root/'metrics/desk18'/(actor+'.json')).read_text())
        candidates=[r for r in source['cells'][target] if r['key']==key]
        check=(max if high else min)(candidates,key=lambda r:r['new'])
        d,i=check['d'],check['i']
        art={}
        for kind in ('low','high','pre','new'):
            rows=g.db.rows(actor,key,kind)
            if rows:art[kind]=rows
        scale,x,y,bounds=registered(g.db,art,278,165)
        panes={}
        masks={}
        top=145+221*j
        for col,kind in enumerate(('low','high','pre','new')):
            left=48+col*290
            ink.rectangle((left,top,left+277,top+164),fill=BAY)
            if kind not in art or not art[kind][i] or not art[kind][i][d]:
                label(ink,left+139,top+79,('New study' if kind=='pre' else 'No matched cell'),15,STEEL,'text','mm')
                continue
            c=art[kind][i][d]
            # The score is on the body layer only. No independent shadow or pool layer.
            im=Image.new('RGBA',(278,165))
            g.db.paint(im,c[:8],scale,x,y,False,kind=='low')
            panes[kind]=im
            masks[kind]=rect(*g.db.frame(c[:8]),kind=='low')
            panel(sheet,im,left,top)
            if kind==target:ink.rectangle((left,top,left+277,top+164),outline=GOLD,width=2)
        if abs(overlap(masks[target],masks['new'])-check['new'])>1e-7:
            raise ValueError('Different metric cell')
        diagram,_=overlay(panes[target],panes['new'])
        panel(sheet,diagram,48+4*290,top)
        label(ink,48,top+189,f'{actor}   /   {key}   /   {HEADINGS[d]}   /   {i:02d}',18,PAPER,'strong',limit=552)
        text='Original' if target=='low' else 'Remaster'
        before='Previous %.3f    /    '%check['pre'] if check['pre'] is not None else ''
        score=f"{text}    /    {before}A01 {check['new']:.3f}    /    {len(candidates)} matched views"
        label(ink,1485,top+189,score,16,MINT if high else ROSE,'mono','rm',812)
        desc.append(dict(actor=actor,key=key,index=i,d=d,target=target,row=check,
                    extent=bounds,scale=scale,origin=[x,y],n=len(candidates)))
    label(ink,48,831,'Gold border marks the measured source. Fixed pivots, inferred headings. Individual examples include silhouettes whose registration is uncertain.',16,SOFT,limit=1430)
    g.save(sheet,title,desc)


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    args=p.parse_args()
    g=Gallery(args.root)
    g.index=json.loads((args.root/'evidence/detail-pages.json').read_text())
    for n,(title,cases) in enumerate(SECTIONS):make(g,title,cases,n==len(SECTIONS)-1)
    (g.root/'evidence/all-details.json').write_text(json.dumps(g.index,indent=1)+'\n')
