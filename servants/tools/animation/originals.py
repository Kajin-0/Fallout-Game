"""Locate printed magenta sheet rules and captions without rescaling the artwork."""
from collections import defaultdict
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

import numpy as np
from PIL import Image, ImageDraw, ImageFont

def rules(mask):
    """Yield each true right/bottom corner. One pixel rules are in the original cells."""
    h,w=mask.shape
    y,x=np.where(np.diff(np.pad(mask,((0,0),(1,1))),axis=1))
    found=[]
    for b,left,end in zip(y[::2],x[::2],x[1::2]):
        if end-left<20 or b<9 or mask[b-1,left+2:end-3].mean()>.85: continue
        # Neighbouring blocks often share a baseline. Split at intermediate uprights.
        ix=np.nonzero(mask[b-8:b,left:end].all(axis=0))[0]+left
        start=int(left)
        for r in ix:
            if r-start<15: start=int(r)+1; continue
            a=np.flatnonzero(~mask[:b,r])
            top=int(a[-1]+1 if len(a) else 0)
            if top>=b-10: continue
            found.append((start,top,int(r+1),int(b+1)))
            start=int(r)+1
    return sorted(found,key=lambda f:(f[1],f[0]))

def caption(mask, box):
    x,_,r,y=box
    # The original caption is set directly below the horizontal rule.
    a=mask[y:y+10,x:min(r,x+270)].copy()
    if not a.any(): return np.zeros((1,1),'?')
    if a.shape[1]>1 and a[:,-1].all(): a[:,-1]=False
    a[a.all(axis=1),:]=False
    out=a.any(axis=0)
    gaps=np.flatnonzero(np.convolve(out.astype(int),np.ones(9,dtype=int),'valid')==0)
    gaps=gaps[gaps>1]
    if len(gaps):a=a[:,:gaps[0]]
    ys,xs=np.nonzero(a)
    return a[ys.min():ys.max()+1,xs.min():xs.max()+1] if len(ys) else np.zeros((1,1),'?')

def mask_for(im):
    assert im.mode=='P'
    pal=np.asarray(im.getpalette()).reshape(-1,3)
    idx=int(np.argmax(pal[:,0]+pal[:,2]-pal[:,1]))
    assert np.all(pal[idx]==[255,0,255])
    return np.array(im)==idx,idx

def cap_id(cap):
    return hashlib.sha256(bytes(cap.shape[0:1])+np.packbits(cap).tobytes()).hexdigest()[:14]

def main(archive,out,ids=None):
    inventory=json.loads((out/'inventory.json').read_text())
    root=out/'old'
    root.mkdir(exist_ok=True)
    labels=defaultdict(list)
    examples={}
    files={}
    with zipfile.ZipFile(archive) as z:
        for ent in inventory['entries']:
            i=ent['id']
            if ent['kind']!='original' or (ids and i not in ids):continue
            with z.open(ent['member']) as f, Image.open(f) as im:
                mask,index=mask_for(im)
                rects=rules(mask)
                pal=np.asarray(im.getpalette()).reshape(-1,3)
                bright=(pal[:,0]>102)&(pal[:,1]==0)&(pal[:,0]==pal[:,2])
                mask=bright[np.asarray(im)]
                blocks=[]
                for j,box in enumerate(rects):
                    cap=caption(mask,box)
                    cid=cap_id(cap)
                    labels[cid].append((i,j))
                    examples[cid]=Image.fromarray((cap*255).astype('u1'))
                    x,y,r,b=box
                    blocks.append(dict(box=box,caption=cid,size=[r-x,b-y]))
                files[i]=blocks
                print(i,ent['actor'],len(blocks),flush=True)
                del mask
    labels=list(labels.items())
    labels.sort(key=lambda item:(-len(item[1]),item[1][0]))
    index={}
    for k in range(0,len(labels),160):
        grid=Image.new('RGB',(4*391,40*28),'#101820')
        draw=ImageDraw.Draw(grid)
        for j,(c,coords) in enumerate(labels[k:k+160]):
            n=j+k
            x,y=(j//40)*391,(j%40)*28
            index[c]=dict(key=n,where=coords)
            draw.text((x,y+4),f'{n:03} {len(coords):02}',fill='#96cae0',font=ImageFont.load_default(size=15))
            cap=examples[c];cap=cap.resize((min(310,cap.width*2),2*cap.height),Image.Resampling.NEAREST)
            grid.paste(cap,(x+64,y+2))
        grid.save(root/f'labels-{k//160}.png')
    (root/'captions.json').write_text(json.dumps(index))
    (root/'blocks.json').write_text(json.dumps(files))
    print(len(files),sum(map(len,files.values())),len(labels))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('ids',type=int,nargs='*')
    args=p.parse_args()
    main(args.archive,args.output,args.ids)
