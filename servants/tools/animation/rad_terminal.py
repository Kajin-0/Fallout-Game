"""Show all six terminal routes captured from scorpion() at native scale."""
import argparse
from pathlib import Path
import json
from PIL import Image,ImageDraw
from banks_io import HEADINGS
from registered_views import Archive
from reel import page,label,verify,digest,encode,SOFT,LINE,BAY,MINT,GOLD
from lineup import quarter


def panel(archive,field,size,rows,index):
    r=rows[5][index]
    at=r['ms']
    if at<400:sheet,key,view=148,index,0
    elif at<460:sheet,key,view=151,0,5
    elif at<740:sheet,key,view=146,index-9,0
    else:sheet,key,view=149,0,5
    reference,_,_=archive.high(sheet,key,view)
    ref=archive.sheets[sheet]
    scale=min(238/(ref['x'][-1]/ref['cols']),130/(ref['y'][-1]/ref['rows']))
    refsize=tuple(round(s*scale) for s in reference.size)
    reference=reference.resize(refsize,Image.Resampling.LANCZOS)
    im=page('Adult radscorpion   /   Fall and pool','15   /   IN-GAME RASTER AT 1×',
            'Actor setting %d    •    %03d ms    •    %s'%(size,at,r['kind'].upper()))
    g=ImageDraw.Draw(im)
    g.rounded_rectangle((48,112,302,251),radius=5,fill=BAY)
    im.paste(reference,(175-reference.width//2,182-reference.height//2),reference)
    label(g,330,135,'SHEET %03d    /    CELL %02d    /    NW INFERRED'%(sheet,key),15,GOLD,'mono')
    label(g,330,172,'The single-angle fall and pool strips play in NW. NE uses the game’s reflection.',22,SOFT,'strong')
    label(g,330,202,'The other four headings reuse hit poses, then reveal the pool beneath a stationary shell.',19,SOFT)
    label(g,330,232,'Source shown at its own sheet scale. All six captures keep the same ground pivot and the live shadow.',16,MINT)
    for d,h in enumerate(HEADINGS):
        row=rows[d][index]
        f=field/row['png']
        if digest(f)!=row['sha256'] or row['ms']!=at:raise ValueError('Modified input')
        if row['residual']>1.e-6 or row['origin']!=[260,226]:raise ValueError('Origin drift')
        x,y=48+486*(d%3),289+288*(d//3)
        a,b,c,e=row['bounds']
        if a<29 or c>=491 or b<12 or e>=270:raise ValueError(('Clipped',row['bounds']))
        frame=Image.open(f).convert('RGB')
        im.paste(frame.crop((29,12,491,270)),(x,y))
        tag='%s %02d'%(row['kind'].upper(),row['number'])
        if row['mirror']:tag+='   /   MIRRORED'
        if 'spread' in row:tag+='   /   REVEAL %.0f%%'%(100*row['spread'])
        label(g,x,y-14,h,17,MINT,'title')
        label(g,x+460,y-14,tag,15,SOFT,'mono','rm')
        oy=y+226-12
        for x0 in [x,x+449]:g.line((x0,oy,x0+12,oy),GOLD,width=2)
    return im


def film(root,archive,field):
    arc=Archive(root/'reference',archive)
    source=json.loads((field/'floor.json').read_text())
    if source['errors'] or len(source['runs'])!=12:raise ValueError('Missing game captures')
    name='15 - Ground and pool'
    evidence=root/'evidence/reels/15'
    stills=root/'review/Boards'/name
    for p in [evidence,stills]:p.mkdir(exist_ok=True,parents=True)
    first=root/'review/Films'/(name+' - Normal.mp4')
    slow=first.with_name(name+' - Quarter.mp4')
    pts=0
    meta=dict(title='Ground and pool',rate=100,actors=['Radscorpion'],capture='scorpion()',
              method='No scaling on game capture. NW-only strip and existing runtime fallbacks. Last exposure held for 360 ms.',
              source=digest(field/'floor.json'),clips=[])
    with encode(first,100,threads=1) as write:
        for size in (148,214):
            rows={r['d']:r['rows'] for r in source['runs'] if r['size']==size}
            times=[r['ms'] for r in rows[5]]+[1100]
            meta['clips'].append(dict(size=size,keys=times[:-1],pts=pts,clipped=0,images=84))
            for i,(a,b) in enumerate(zip(times,times[1:])):
                frame=panel(arc,field,size,rows,i)
                if i in (0,5,8,10,13):
                    frame.save(stills/('%d - %03d ms.png'%(size,a)),compress_level=3)
                if (b-a)%10:raise ValueError('Off-grid exposure')
                for _ in range((b-a)//10):write(frame);pts+=1
    meta['normal']=verify(first,pts,100)
    meta['quarter']=quarter(first,slow,pts,100)
    (evidence/'complete.json').write_text(json.dumps(meta,indent=1)+'\n')
    print('terminal frames',pts,'captured',sum(r['images'] for r in meta['clips']))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','archive','field'):p.add_argument(k,type=Path)
    film(**vars(p.parse_args()))
