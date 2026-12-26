"""Flag disconnected edge clusters and abnormal silhouettes without repairing images."""
import argparse
import json
from pathlib import Path
from collections import Counter

import numpy as np
from PIL import Image,ImageDraw
from grids import rects
from registered_views import Archive


def diagnose(archive,reference,folder):
    src=Archive(reference,archive)
    folder.mkdir(parents=True,exist_ok=True)
    data=[]
    n=0
    gallery=[]
    for key,blocks in src.blocks.items():
        im,mask=src.original(int(key))
        index=np.asarray(im)
        for j,r in enumerate(blocks):
            if r['kind']=='target':continue
            group=np.array(r['occupied']).reshape(r['rows'],r['cols'])
            for i,(x,y,u,v) in enumerate(rects(r['box'],r['rows'],r['cols'])):
                row,col=divmod(i,r['cols'])
                cell=mask[index[y:v,x:u]]
                h,w=cell.shape
                occupied=int(cell.sum())
                n+=1
                if not occupied:continue
                issues=[]
                for g,axis in [(cell,'horizontal'),(cell.T,'vertical')]:
                    side=g.shape[1]
                    if side<12:continue
                    a=side//3
                    centre=int(g[:,a:side-a].sum())
                    left=int(g[:,:a].sum())
                    right=int(g[:,side-a:].sum())
                    if centre<.06*occupied and min(left,right)>.04*occupied:
                        issues.append(axis+' split')
                    elif max(left,right)>.97*occupied and side>=48:
                        issues.append(axis+' edge')
                if r['cols']>=5:
                    area=np.median(group[row])
                    if area>=200 and occupied<.32*area:
                        issues.append('low coverage')
                if not issues:continue
                label=f"#{key}   block {j}   row {row} col {col}"
                data.append(dict(source=int(key),block=j,caption=r['label'],row=row,col=col,
                    size=[w,h],occupied=occupied,suspect=issues))
                if len(gallery)<48 or key=='142':
                    gallery.append((key=='142',im.crop((x,y,u,v)).convert('RGB'),label,issues[0]))
        del index
        print(key,'cumulative',n,len(data),flush=True)
    gallery.sort(key=lambda x:not x[0])
    w,h=232,157
    p=Image.new('RGB',(w*5,h*6),'#1b2325')
    g=ImageDraw.Draw(p)
    for i,(_,tile,label,issue) in enumerate(gallery[:30]):
        x,y=i%5*w,i//5*h
        g.text((x+4,y+4),label,'#f6d18a')
        g.text((x+4,y+18),issue,'#b7d6cc')
        scale=min((w-12)/tile.width,(h-38)/tile.height)
        p.paste(tile.resize((round(tile.width*scale),round(tile.height*scale)),
                Image.Resampling.NEAREST),(x+4,y+34))
    p.save(folder/'suspect.png')
    result=dict(method='Zero-based indices. Foreground shape flags are review leads. No re-centering, correction, substitution or score exclusion.',
                examined_non_target=n,counts=Counter(i for r in data for i in r['suspect']),cells=data)
    (folder/'suspect.json').write_text(json.dumps(result,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for f in ('archive','reference','folder'):p.add_argument(f,type=Path)
    diagnose(**vars(p.parse_args()))
