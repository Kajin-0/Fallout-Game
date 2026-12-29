"""Render the registered actor, never a strip. One independently recoverable page per action."""
import os
import sys
import time
import json
import hashlib
from pathlib import Path
from importlib import import_module
import numpy as np
from PIL import Image

from anatomy import Actor,transform
from stage_guard import writable
from compare import Source, profiles, DIRS

actors={109:'SuperMutant',105:'Ghoul',100:'Deathclaw',102:'Brahmin'}


def join(view):
    (a,x,y),(b,s,t)=view
    dx,dy=max(x,2*s),max(y,2*t)
    w=dx+max(a.width-x,2*(b.width-s))
    h=dy+max(a.height-y,2*(b.height-t))
    im=Image.new('RGBA',(w,h))
    im.alpha_composite(b.resize((2*b.width,2*b.height)),(dx-2*s,dy-2*t))
    im.alpha_composite(a,(dx-x,dy-y))
    k=2/3
    im=im.resize((round(w*k),round(h*k)),Image.Resampling.LANCZOS)
    return im,round(dx*k),round(dy*k),a.size


def pack(cellset):
    layout={}
    x=y=height=width=0
    for idx,(im,px,py,_) in sorted(cellset.items(),key=lambda pair:-pair[1][0].height):
        w,h=im.size
        if x+4+w>2048:
            x=0
            y=height
        layout[idx]=[x+2,y+2,w,h,px,py]
        x+=w+4
        height=max(height,y+h+4)
        width=max(width,x)
    assert height<=4096
    page=Image.new('RGBA',(width,height))
    for idx,(im,*_) in cellset.items():
        page.paste(im,tuple(layout[idx][:2]))
    return page,layout


def bake(sid,selected):
    root=Path(os.environ['O'])/str(sid)
    pages=writable(Path(os.environ['O'])/'pages')
    pages.mkdir(exist_ok=True)
    ref=Source(sid)
    profile=import_module(profiles[sid])
    actor=Actor(root,profile)
    marks=json.loads((root/'bind.json').read_bytes())
    for b,rows in ref.clips.items():
        if selected and b not in selected:continue
        started=time.monotonic()
        first=rows[0][0]
        group,name=first['weapon'],first['action']
        counts=[len(row) for row in rows]
        track={}
        records=[]
        cellset={}
        indices=[[] for _ in rows]
        cached={}
        for n in sorted(set(counts)):
            mats=[]
            for j in range(n):
                match=[d for d,row in enumerate(rows) if len(row)==n]
                signature=tuple(rows[d][j]['rgba'] for d in match)
                if signature not in cached:
                    pose=profile.pose(group,name,j,n)
                    # Only the registered headings from the matching-length sequence are emitted.
                    views,m,z=actor.evaluate(pose)
                    if pose.prop is not None:
                        track[f'prop{n}_{j}']=pose.prop[0]-[0,0,z]
                    cached[signature]=(views,m,z,pose)
                views,m,z,pose=cached[signature]
                mats.append(m)
                points={k:transform(pose.j[k],v).tolist() for k,v in zip(pose.j,m)}
                for d in match:
                    r=rows[d][j]
                    im,px,py,size=join(views[d])
                    source=ref.cell(r)
                    # Repeated source exposure: use the same rendered tile, including direction-specific holds.
                    identity=(d,r['rgba'])
                    cellset.setdefault(identity,(im,px,py,size))
                    indices[d].append(identity)
                    records.append(dict(dir=DIRS[d],key=j,keys=n,hash=r['rgba'],size=size,
                                        height=int(r['height']),ground=z,contacts=pose.contacts,points=points))
            track['keys'+str(n)]=np.array(mats)
        page,layout=pack(cellset)
        stem=f'{sid}-{b}'
        path=pages/(stem+'.webp')
        page.save(path,quality=94,method=3)
        np.savez_compressed(root/(stem+'.npz'),**track)
        meta=dict(sid=sid,group=group,name=name,actor=actors[sid],block=b,page=path.name,
            contact=int(first['estimatedContact']) if first['estimatedContact'] else None,
            width=page.width,height=page.height,master=marks['source'],
            sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
            frames=[[layout[i] for i in line] for line in indices])
        (pages/(stem+'.json')).write_text(json.dumps(meta,separators=(',',':')))
        (root/(stem+'.json')).write_text(json.dumps(records))
        print(stem,group,name,counts,len(cellset),page.size,path.stat().st_size,
              round(time.monotonic()-started,2),flush=True)


if __name__=='__main__':
    bake(int(sys.argv[1]),list(map(int,sys.argv[2:])))
