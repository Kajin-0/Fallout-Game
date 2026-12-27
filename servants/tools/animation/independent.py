"""Independent dog, rat, and female registrations. No character substitution."""
import argparse
import json
from pathlib import Path
from functools import lru_cache
import numpy as np
from PIL import Image

NATIVE=('VaultFemale','Dog','Rat')
CITY={'VaultFemale':'Vault13Female','Primitive':'PrimitiveMale','PrimitiveFemale':'PrimitiveFemale',
      'LongHair':'LongHairJacket'}


@lru_cache(None)
def atlas(game,actor):
    if actor in CITY:
        path=game/'engine/city-data.js'
        data=path.read_text()
        start=data.index('const cityFrames=')+len('const cityFrames=')
        return game/'art/city'/(CITY[actor]+'.webp'),json.JSONDecoder().raw_decode(data,start)[0][CITY[actor]],153
    path=game/'engine'/(actor.lower()+'-data.js')
    data=path.read_text().split('=',1)[1].lstrip()
    bank=json.JSONDecoder().raw_decode(data)[0]
    return game/'art'/(actor.lower()+'.webp'),bank['frames'],bank['ppm']


def board(im,origin,ppm,density,body=True):
    # Fixed actor registration. No use of the visible bounding box to align
    # subjects, and no per-frame normalization.
    k=density/ppm*(1 if body else 2)
    size=round(4.6*density)
    im=im.getchannel('A')
    if k!=1.:
        im=im.resize(tuple(round(u*k) for u in im.size),Image.Resampling.LANCZOS)
    left,top=[size//2-round(u*k) for u in origin]
    if min(left,top,size-left-im.width,size-top-im.height)<0:
        raise ValueError('Frame outside the registered plate')
    canvas=Image.new('L',(size,size))
    canvas.paste(im,(left,top))
    return np.asarray(canvas)


def compare(folder,game_page,frames,ppm,report):
    records=[]
    src=Image.open(game_page).convert('RGBA')
    density=report['ppm']
    for k,rows in report['clips'].items():
        if len(rows)!=len(frames[k.lower()]):raise ValueError('Incompatible sequence')
        for i,row in enumerate(rows):
            if row['local']>1e-11 or row['raster']>5e-7 or row['border']>1e-10:
                raise ValueError('Unaudited head')
            if len(row['views'])!=6:raise ValueError('Incomplete viewpoints')
            for d,views in enumerate(row['views']):
                a=dict(clip=k,key=i,d=d)
                for j,(path,w,h,x,y) in enumerate(views):
                    im=Image.open(folder/path)
                    assert im.size==(w,h)
                    u,v,m,n,b,c=frames[k.lower()][i][d][j]
                    assert min(u,v,src.width-u-m,src.height-v-n)>=0
                    prev=src.crop((u,v,u+m,v+n))
                    p=board(prev,(b,c),ppm,density,j==0)
                    q=board(im,(x,y),density,density,j==0)
                    # Body and soft shadow alpha are separate measurements.
                    a['shadow' if j else 'body']=float(np.minimum(p,q).sum()/np.maximum(p,q).sum())
                    if j==0:
                        p=p>=64
                        q=q>=64
                        a['iou']=float((p&q).sum()/(p|q).sum())
                        a['heightDelta']=int(q.any(1).sum())-int(p.any(1).sum())
                records.append(a)
    return records


def contacts(report):
    gait={}
    for k,stride in report['stride'].items():
        rows=report['clips'][k]
        pairs=[]
        for i,r in enumerate(rows):
            for side,p in r['feet'].items():
                t=rows[(i+1)%len(rows)]['feet'][side]
                if max(p['floor'],t['floor'])<.003:
                    # Same rest vertex set tracked through support. Report
                    # horizontal transport in the actor's own coordinate frame.
                    drift=np.array(t['sole'])-p['sole']+[0,stride/len(rows),0]
                    pairs.append(dict(key=i,side=side,drift_mm=(drift*1000).tolist(),
                                      xy_mm=float(np.linalg.norm(drift[:2])*1000)))
        gait[k]=pairs
    return gait


def summary(rows):
    return {k:dict(n=len(r),minimum=min(x['iou'] for x in r),
            median=float(np.median([x['iou'] for x in r])),
            worst=min(r,key=lambda x:x['iou']),
            shadow_min=min(x['shadow'] for x in r),
            directions=[min(x['iou'] for x in r if x['d']==i) for i in range(6)])
            for k in sorted({x['clip'] for x in rows}) if (r:=[x for x in rows if x['clip']==k])}


def audit(game,root,stage,out):
    records={}
    for actor in NATIVE:
        folder=root/'bakes'/stage/actor
        report=json.loads((folder/'report.json').read_text())
        meters=[r for rows in report['clips'].values() for r in rows]
        s=records[actor]=dict(max_local=max(r['local'] for r in meters),
            max_raster=max(r['raster'] for r in meters),max_border=max(r['border'] for r in meters),
            min_z_mm=1000*min(r['floor'] for r in meters),poses=len(meters),
            protected=report['protected'],contacts=contacts(report))
        sets={'game':atlas(game,actor)}
        if actor=='VaultFemale':
            path=root/'masters/accepted/Original.json'
            sets['blue']=(path.with_suffix('.webp'),json.loads(path.read_text())['clips'],210)
        for role,bank in sets.items():
            rows=compare(folder,*bank,report)
            s[role]=dict(comparison=summary(rows),frames=rows)
            print(actor,role,len(rows),{k:round(v['minimum'],4) for k,v in s[role]['comparison'].items()},
                'max pad drift mm',{k:round(max((p['xy_mm'] for p in v),default=-1),2) for k,v in s['contacts'].items()},flush=True)
    out.write_text(json.dumps(records,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('game',type=Path)
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('output',type=Path)
    a=p.parse_args()
    audit(a.game,a.root,a.stage,a.output)
