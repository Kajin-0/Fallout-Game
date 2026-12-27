"""Render synchronized contact films from the two mapper lossless captures."""
import argparse
from contextlib import ExitStack
import json
from pathlib import Path
import numpy as np
from PIL import ImageDraw, Image

from reel import decode,encode,verify,digest,page,label,GOLD,MINT,WASH,PAPER,SOFT,STEEL,BAY,LINE
from stance import check,groups,traces,HEADINGS


def markers(c,marks):
    spans,_,_=groups(c,marks)
    by={}
    for step,v in spans.items():
        centre=v[:,:2].mean(axis=0)
        for x,y,k,j,tick in v:
            by[int(tick)]=(x,y,float(np.linalg.norm(np.array([x,y])-centre)))
    return by


def panel(cases,metric,speed):
    c=cases[0]
    title='Run' if c['run'] else 'Walk'
    direction=HEADINGS[c['d']]
    im=page('Vault 13   /   '+title+'    ·    '+direction,'01    /    FOOT CONTACT',
            f'Mapper yard    /    Size 148    /    {speed} speed')
    g=ImageDraw.Draw(im)
    for n,(head,kind,col) in enumerate((('Pre-A01','before',GOLD),('Candidate','after',MINT))):
        x=48+736*n
        g.rectangle((x,118,x+4,145),fill=col)
        label(g,x+19,131,head,22,PAPER,'strong')
        label(g,x+704,131,'GAMEPLAY    1×',15,SOFT,'mono','rm')
        g.rounded_rectangle((x,588,x+703,776),radius=8,fill=BAY)
        label(g,x+427,617,'SOLE DRIFT',14,col,'mono')
        data=metric[kind]
        label(g,x+427,663,f"{data['drift_pct'][1]:.2f}%",37,PAPER,'title')
        label(g,x+427,704,'p95 of standing height',17,SOFT)
        label(g,x+427,744,f"{data['n']} samples  /  {data['arcs']} stances",15,SOFT,'mono')
    label(g,48,822,'4× detail follows the same game path. Rings mark visible soles. Hidden and airborne keys are omitted.',18,SOFT)
    return im


def draw(im,cases,foot,raw,i):
    tile=im.copy()
    g=ImageDraw.Draw(tile)
    row=cases[0]['rows'][i]
    pos=(round(row['x']-479),round(row['y']-274))
    # The inset follows engine coordinates, never a detected actor or boot.
    cx=max(50,min(654,pos[0]))
    cy=max(20,min(396,pos[1]+4))
    for n,src in enumerate(raw):
        x=48+n*736
        tile.paste(src,(x,158))
        box=(cx-49,cy-20,cx+49,cy+20)
        patch=src.crop(box).resize((392,160),Image.Resampling.NEAREST)
        tile.paste(patch,(x+14,602))
        if row['tick'] in foot[n]:
            px,py,delta=foot[n][row['tick']]
            u=x+14+4*(px-479-box[0]);v=602+4*(py-274-box[1])
            if not (x+26<=u<=x+394 and 614<=v<=750):raise ValueError(('Marker clipped',u,v,i))
            for r,w,col in ((10,4,'#101c20'),(10,2,MINT if n else GOLD)):
                g.ellipse((u-r,v-r,u+r,v+r),outline=col,width=w)
    key=str(row['key']).split(':')[-1]
    label(g,1488,822,f"KEY {int(key):02d}     TICK {row['tick']:03d}   /   60 Hz",16,PAPER,'mono','rm')
    g.rectangle((48,791,1488,793),fill=LINE)
    g.rectangle((48,791,48+1440*(i+1)/len(cases[0]['rows']),793),fill=MINT)
    return tile


def render(root,inputs,measures,output,proof,test):
    proof.mkdir(parents=True,exist_ok=True)
    output.mkdir(parents=True,exist_ok=True)
    m=json.loads(measures.read_text())
    table=next(x['straight'] for x in m if x['fps']==60)
    marks=json.loads((root/'mapper/sole-marks.json').read_text())
    src=[traces(v,60) for v in inputs]
    for s in src:
        assert not s['errors'] and s['camera']['capture']==[704,416] and s['camera']['origin']==[479,274]
    files=[v/'plant-60.mkv' for v in inputs]
    tracks=[]
    n=0
    speeds=[('Normal',60),('Quarter',15)]
    paths=[output/f'01 - Foot contact - {mode}.mp4' for mode,fps in speeds]
    with ExitStack() as stack:
        frames=[stack.enter_context(decode(path,(704,416))) for path in files]
        movies=[] if test else [stack.enter_context(encode(path,fps,threads=1))
                                for path,(_,fps) in zip(paths,speeds)]
        for cases in zip(*(s['cases'] for s in src),strict=True):
            c=cases[0]
            if c['tag']!='straight':continue
            summary=check(*cases)
            assert all(t['frame0']==n and t['frames']==len(c['rows']) for t in cases)
            key=('run ' if c['run'] else 'walk ')+HEADINGS[c['d']]
            tracks.append(dict(name=key,first=n,n=c['frames'],validation=summary))
            foot=[markers(t,marks) for t in cases]
            bases=[panel(cases,table[key],name) for name,_ in speeds]
            changed=0
            for i in range(c['frames']):
                raw=[frame() for frame in frames]
                same=raw[0].tobytes()==raw[1].tobytes()
                if not same:changed+=1
                if not same and not summary['changed']:raise ValueError(('Unexpected gameplay difference',key,i))
                keep=i==c['frames']//2 or (c['d'] in (0,5) and i in (11,14,18,22,25,26,28))
                if keep or not test:
                    for index,base in enumerate(bases):
                        tile=draw(base,cases,foot,raw,i)
                        if keep and index==0:tile.save(proof/f"{key.replace(' ','-')}-{i:03d}.png",compress_level=2)
                        if not test:movies[index](tile)
                n+=1
            tracks[-1]['different_frames']=changed
            print(key,n,changed,flush=True)
    assert n==sum(s['frames'] for s in src[0]['cases'])
    info=dict(segments=tracks,captures=[digest(v) for v in files])
    if not test:info['movies']=[verify(path,n,fps) for path,(_,fps) in zip(paths,speeds)]
    (proof/('sample.json' if test else 'complete.json')).write_text(json.dumps(info,indent=2)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for f in ('root','before','after','metrics','output','proof'):p.add_argument(f,type=Path)
    p.add_argument('--sample',action='store_true')
    a=p.parse_args()
    render(a.root,[a.before,a.after],a.metrics,a.output,a.proof,a.sample)
