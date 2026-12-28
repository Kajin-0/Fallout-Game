"""Verify typed sheet matches against the archive before using local art.

The original numbered guide and the registered colour artwork have different
roles. The first identifies an actual prototype and component. The second
supplies colour inside that exact silhouette. No changes to the floor plan,
lighting, pivots, object flags or original kit.
"""
import argparse
from collections import defaultdict, Counter
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageFilter

from archive import Archive, KINDS
from frames import image_at
from labels import load


def locate(gray, ink, mask, box, kind):
    """Search local printed frame origins. Rank by trimmed pixel error,
    then verify on ALL visible source pixels including internal highlights."""
    y,x=np.where(mask)
    if x.size<32:
        return
    a,b,c,d=box
    h,w=ink.shape
    width,height=c-a,d-b
    dx,dy=(7,7) if kind==2 else (12,13)
    if kind==4:
        dx,dy=24,18
    x0,x1=max(0,min(a,c-w)-dx),min(gray.shape[1]-w,max(c-w,a)+dx)
    y0,y1=max(0,min(b,d-h)-dy),min(gray.shape[0]-h,max(d-h,b)+dy)
    if x0>x1 or y0>y1 or (y1+1-y0)*(x1+1-x0)>54000:
        return
    if kind==3 and (w>width+18 or h>height+29):
        return
    # Spread the samples over both height and tone. No stochastic hits.
    unit=np.linspace(0,len(x)-1,min(x.size,37),dtype=int)
    samp=np.r_[unit,np.argsort(ink[y,x])[-5:]]
    f=np.zeros((y1-y0+1,x1-x0+1),np.float32)
    for cx,cy in zip(x[samp],y[samp]):
        f+=np.abs(gray[y0+cy:y1+1+cy,x0+cx:x1+1+cx].astype('f')-int(ink[cy,cx]))
    i,j=np.unravel_index(f.argmin(),f.shape)
    a0=x0+int(j)
    b0=y0+int(i)
    ref=gray[b0:b0+h,a0:a0+w][mask].astype('f')
    src=ink[mask].astype('f')
    err=float(np.mean(np.abs(src-ref)))
    sd=np.std(src)
    cor=float(np.mean((src-src.mean())*(ref-ref.mean()))/max(.01,sd*np.std(ref)))
    # Portion of the archive silhouette within the approved registration.
    ux,uy=x+a0-a,y+b0-b
    inside=(ux>=0)&(uy>=0)&(ux<width)&(uy<height)
    return dict(error=round(err,2),agreement=round(cor,3),inside=round(float(inside.mean()),3),
                box=[a0,b0,a0+w,b0+h])


def ranges(hits,box,kind):
    a,b,c,d=box
    u=(a+c)/2
    v=(b+d)/2
    found=[]
    for x,y,r,s,q in hits:
        if len(s)>11 or s.count('/')>1 or y<62:
            continue
        if kind==4:
            if not s.isdigit() or len(s)>4 or s[0]=='0':
                continue
            # Tile panel caption lies to the right of a set of four.
            dis=abs(x-53-u)+2*abs(y+22-v)
            if abs(y+22-v)>46 or not a-40<x<c+105:
                continue
        else:
            if len(s)<3 or not d-16<=y<d+82:
                continue
            dis=abs((x+r)/2-u)+1.6*abs(y-13-d)
            if dis>max(99,c-a):
                continue
        try:
            ids=list(map(int,s.split('/')))
        except ValueError:
            continue
        if len(ids)==2 and (ids[1]-ids[0]>22 or ids[1]<ids[0]):
            continue
        found.append((dis,x,y,r,ids))
    checks={}
    for dist,x,y,r,ids in sorted(found)[:(4 if kind==4 else 2)]:
        if kind==3 and len(ids)==1:
            # A faint slash sometimes splits a printed wall run.
            for _,xx,yy,rr,ns in found:
                if abs(yy-y)<=1 and 3<xx-r<17 and 0<ns[0]-ids[0]<=14:
                    ids=ids+[ns[0]]
                    break
        for n in range(ids[0],ids[-1]+1):
            checks.setdefault(n,dict(printed=ids,at=[x,y]))
    return checks


def build(args):
    base=args.kit
    catalog=json.loads((base/'catalog.json').read_bytes())
    frames=json.loads((args.records/'frames.json').read_bytes())
    labels=json.loads(args.labels.read_bytes())
    manual=json.loads(args.adjustments.read_bytes())
    dat=Archive(args.dat)
    pal=bytes(min(255,round(x*255/63)) for x in dat.read('color.pal')[:768])
    by_fid=defaultdict(list)
    for key,value in frames.items():
        if value['frame']==0:
            by_fid[value['fid']].append(key)
    results={}
    chosen={}
    stats=Counter()
    with ZipFile(args.pack) as pack:
        for i,group in enumerate(catalog['sources']):
            if not group['file'].startswith('Map/'):
                continue
            kind=KINDS.index(Path(group['file']).stem.split('_')[0].lower())
            gray=load(pack,group['reference'])
            hits=labels[group['reference']]
            for p in catalog['pieces']:
                if p['source']!=i:continue
                key=p['id']
                info=results[key]={'sheet':group['file'],'kind':kind}
                if key in manual.get('exclude',{}):
                    info['hold']=manual['exclude'][key]
                    continue
                if kind==0:
                    # Numbered item sheets are independent sub-pages. Require
                    # locally registered label and old image bounds.
                    if key not in manual.get('items',{}):
                        info['hold']='subpage not registered'
                        continue
                    box=manual['items'][key]
                else:
                    box=catalog['guides'][key]['rect']
                a,b,c,d=box
                with Image.open(base/p['art']) as image:
                    shade=Image.new('RGB',image.size)
                    shade.paste(image,mask=image.getchannel('A'))
                    new=np.asarray(shade.convert('L').resize((c-a,d-b))).astype('f')
                old=gray[b:d,a:c].astype('f')
                if kind==4:
                    # The approved terrain crop already removes three
                    # neighbours. Apply that same diamond to the guide.
                    yy,xx=np.mgrid[0:d-b,0:c-a]+.5
                    u,v=xx/(c-a),yy/(d-b)
                    old*=((v+u*5/9>=1/3)&(v+u*5/9<=11/9)&(v-u*5/3>=-1)&(v-u*5/3<=1/3))
                overlap=((old>24)&(new>24)).sum()/max(1,((old>24)|(new>24)).sum())
                similarity=float(np.sum(old*new)/max(.001,np.linalg.norm(old)*np.linalg.norm(new)))
                info.update(mask=round(float(overlap),3),tone=round(similarity,3))
                guesses=ranges(hits,box,kind)
                if key in manual.get('printed',{}):
                    printed=manual['printed'][key]
                    guesses={n:dict(printed=printed,at='checked') for n in range(printed[0],printed[-1]+1)}
                info.update(guide=box,candidates=list(guesses),confirmed=[])
                for n,tag in guesses.items():
                    # Validate against the type's PRO list, not the FRM
                    # name or a naked index with a guessed universal offset.
                    pid=(kind<<24)+(n+1)
                    try:
                        proto=dat.proto(pid)
                        if proto['pid']!=pid:continue
                        fid=proto['fid']
                        source=dat.art(fid)
                        if fid>>24!=kind:continue
                        (w,h),_,pixels,count,rate=image_at(dat.read(source))
                    except (KeyError, ValueError, IndexError):
                        continue
                    im=Image.frombytes('P',(w,h),pixels)
                    im.putpalette(pal)
                    ink=np.asarray(im.convert('L'))
                    mask=np.asarray(im)>0
                    hit=locate(gray,ink,mask,box,kind)
                    if kind==4 and (not hit or hit['inside']<.75 or hit['agreement']<.8):
                        # Contact sheets repeat a tile four times with white
                        # seams. Match its interior separately from those rules.
                        core=np.asarray(Image.fromarray(mask.astype('uint8')).filter(ImageFilter.MinFilter(7)))>0
                        trim=locate(gray,ink,core,box,kind)
                        if (trim and trim['inside']>.87 and trim['error']<10 and trim['agreement']>.6
                            and (not hit or trim['agreement']>hit['agreement'])):
                            trim['interior']=True
                            hit=trim
                    if not hit or hit['inside']<.58:continue
                    if hit['error']>11 or (hit['agreement']<.76 and not hit.get('interior')):
                        continue
                    a,b,c,d=box
                    l,t,r,bottom=hit['box']
                    align=[round(v,6) for v in ((a-l)/w,(b-t)/h,(c-a)/w,(d-b)/h)]
                    # A local override can withhold a contaminated registration.
                    # A passing alias requires the selected pose, not just its PID.
                    if kind==4:
                        align=[0,0,1,1]
                    match=dict(**tag,pid=pid,proto=proto['file'],fid=fid,frame=source,**hit,align=align)
                    info['confirmed'].append(match)
                    if p.get('legacyIssue') or key in manual.get('hold',{}):
                        info['hold']='retired or withheld'
                        continue
                    if key not in manual.get('cleared',[]) and (overlap<.64 or similarity<.83):
                        info['hold']='silhouette or tone'
                        continue
                    if key not in manual.get('cleared',[]) and 'variant-in-old-sheet' in p.get('review',[]):
                        info['hold']='changed on guide'
                        continue
                    if hit['inside']<(.62 if kind==4 else .87):continue
                    if kind==4 and (w,h)!=(80,36):continue
                    for asset in by_fid.get(fid,[]):
                        row=frames[asset]
                        if row['source']!=source or row['pixels']!=[w,h]:continue
                        if kind!=4 and pid!=row['pid']:continue
                        if row['rotation'] and image_at(dat.read(source),row['rotation'])[2]!=pixels:continue
                        score=hit['inside']+hit['agreement']-.014*hit['error']
                        if score>chosen.get(asset,{}).get('score',0):
                            chosen[asset]=dict(id=key,align=align,score=round(score,4))
            stats[kind]+=sum(1 for v in results.values() if v['sheet']==group['file'] and v.get('confirmed'))
            print(group['file'],stats[kind],flush=True)
    args.out.write_text(json.dumps(results))
    args.links.write_text(json.dumps(chosen))
    if args.apply:
        path=base/'survey'/'pieces.json'
        rows=json.loads(path.read_bytes())
        for row in rows:
            row.pop('registration',None)
            if row['id'] in chosen:
                hit=chosen[row['id']]
                row['registration']=[hit['id'],hit['align']]
        dest=path.with_suffix('.pending')
        dest.write_text(json.dumps(rows,separators=(',',':')))
        dest.replace(path)
    print('Matching references',len(chosen),len(set(row['id'] for row in chosen.values())),'registrations',stats)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    for key in ['dat','pack','kit','records','labels','adjustments','out','links']:
        ap.add_argument(key,type=Path)
    ap.add_argument('--apply',action='store_true',help='Attach reversible references to the installed frame bank')
    build(ap.parse_args())
