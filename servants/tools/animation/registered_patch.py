"""Route a depth-tested arm change into a private copy of a registered page.

A crop never changes origin or extent. An immutable holdout around every
projected head vertex remains the original decoded RGBA. No head vertex or
pixel is an input to the body change pass. No source art is written.
"""
from collections import defaultdict
from functools import lru_cache
import argparse
import json
from pathlib import Path

import numpy as np
from scipy.spatial import ConvexHull
from scipy.ndimage import maximum_filter
from PIL import Image,ImageDraw

from banks_io import Runtime
from bake import Baker
from camera5 import basis
from project_rig import LockedRig
from rigid_source import fingerprint
from tracks import load_takes,file_hash,encode


def register(view,size,x,y):
    im,u,v,markers=view
    assert int(x)==x and int(y)==y
    a,b=int(u-x),int(v-y)
    w,h=size
    margin=np.array(im)[:,:,3].copy()
    margin[max(0,b):max(0,b+h),max(0,a):max(0,a+w)]=0
    if margin.max()>4:
        raise ValueError('Outside existing registration')
    return np.array(im.crop((a,b,a+w,b+h)))


def premul(a):
    b=a.astype('i')
    b[:,:3]=b[:,:3]*b[:,3:]//255
    return b


def holdout(vertices,project,size,scale,x,y):
    points=vertices@project.T*scale+[x,y]
    polygon=np.rint(points[ConvexHull(points).vertices]).astype('i')
    mask=Image.new('L',size)
    ImageDraw.Draw(mask).polygon([tuple(p) for p in polygon],fill=1)
    return maximum_filter(np.asarray(mask),size=11)>0,polygon.tolist()


def composite(game,pre,now,guard):
    # Only registered body samples with a material 3D visibility or shading
    # difference may change, plus a two-pixel native antialiasing footprint.
    rgba=np.array(game)
    outside=~guard
    difference=np.zeros(guard.shape,'i')
    difference[outside]=np.max(abs(premul(pre[outside])-premul(now[outside])),axis=1)
    write=(maximum_filter(difference,size=5)>5)&outside
    alpha=rgba[:,:,3].astype('i')
    model=pre[:,:,3].astype('i')
    observed=(alpha>127)&outside
    predicted=(model>127)&outside
    iou=np.count_nonzero(observed&predicted)/np.count_nonzero(observed|predicted)
    if iou<.97:
        raise ValueError('Inherited body registration does not track runtime %.4f'%iou)
    prior=rgba.copy()
    rgba[write]=now[write]
    changed=np.any(rgba!=prior,axis=2)
    assert not (guard&changed).any()
    edge=max(rgba[[0,-1],:,3].max(),rgba[:,[0,-1],3].max())
    if edge>=96:raise ValueError('Body at page margin')
    return Image.fromarray(rgba),dict(locked=int(guard.sum()),head=fingerprint(prior[guard]),
                pixels=int(changed.sum()),prior_body_registration=float(iou),max_edge=int(edge))


def render(q,b,k,i,t):
    q.restore(k,i,*t[i])
    views,_,offset=b.render()
    assert abs(offset)<1.e-9
    head=q.deform()[q.source.head]
    return head,views,basis(q.override)[1]


def plan(game,actor,base,current):
    groups=defaultdict(list)
    for name,actions in game.humanFrames.items():
        for k,clip in actions.items():
            for i,row in enumerate(clip):
                for d,r in enumerate(row):
                    groups[game.humanSheets[r[0]],*r[1:5]].append((name,k,i,d))
    requested=set()
    for k,t in current.items():
        for i,(p,m) in enumerate(t):
            old,was=base[k][i]
            assert all(np.array_equal(p[j],old[j]) for j in [0,1,2,3,4,8,*range(12,20)])
            assert m['prop']==was['prop']
            if not np.array_equal(old,p) or was['hands']!=m['hands']:
                requested.update((actor,k,i,d) for d in range(6))
    chosen={}
    for region,entries in groups.items():
        if not requested.intersection(entries):continue
        if not requested.issuperset(entries):raise ValueError(('Alias left behind',entries))
        _,k,i,d=entries[0]
        p,m=current[k][i]
        for a,other,j,view in entries:
            pp,mm=current[other][j]
            if a!=actor or view!=d or not np.array_equal(pp,p) or mm['prop']!=m['prop'] or mm['hands']!=m['hands']:
                raise ValueError(('Divergent cells sharing an atlas rectangle',entries))
        chosen[region]=entries
    assert sum(map(len,chosen.values()))==len(requested) and requested
    return chosen


def create(root,masters,prior,folder,actor,dest):
    root=root.resolve()
    dest=dest.resolve()
    if dest.is_relative_to(root) or dest.exists():
        raise ValueError('Use a new, private output outside the project')
    game=Runtime(root)
    q=LockedRig(masters,actor)
    b=Baker(q)
    base=load_takes(prior)
    current=load_takes(folder)
    current={k:t for k,t in current.items() if k.startswith('spear/')}
    chosen=plan(game,actor,base,current)
    dest.mkdir(parents=True)
    pages={}
    cells=[]
    @lru_cache(maxsize=30)
    def pair(k,i):
        head,pre,cams=render(q,b,k,i,base[k])
        head2,now,cams2=render(q,b,k,i,current[k])
        assert np.array_equal(head,head2) and np.array_equal(cams,cams2)
        return head,pre,now,cams

    for region,entries in chosen.items():
        file,x,y,w,h=region
        name,k,i,d=entries[0]
        if file not in pages:
            assert file.startswith('art/human/'+actor+'-spear-') and '..' not in file
            pages[file]=game.page(file).copy()
        original,ox,oy,ppm=game.cell(name,k,i,d)
        assert ppm==b.ppm
        head,pre,now,cams=pair(k,i)
        protected,polygon=holdout(head,cams[d],(w,h),ppm,ox,oy)
        result,r=composite(original,register(pre[d],(w,h),ox,oy),
                            register(now[d],(w,h),ox,oy),protected)
        pages[file].paste(result,(x,y))
        cells.append(dict(region=region,aliases=entries,polygon=polygon,**r))
    report={}
    for file,im in pages.items():
        path=dest/file
        path.parent.mkdir(parents=True,exist_ok=True)
        im.save(path,'WEBP',lossless=True,exact=True,method=3)
        with Image.open(path) as check:
            if check.convert('RGBA').tobytes()!=im.tobytes(): raise ValueError('Lossless readback failed')
        allowed=np.zeros((im.height,im.width),bool)
        for r in cells:
            f,x,y,w,h=r['region']
            if f!=file:continue
            assert not allowed[y:y+h,x:x+w].any()
            allowed[y:y+h,x:x+w]=True
        # Bounded strips avoid allocating a second full 4K-page array.
        px=0
        for y in range(0,im.height,256):
            rect=(0,y,im.width,min(im.height,y+256))
            changed=np.any(np.asarray(im.crop(rect))!=np.asarray(game.page(file).crop(rect)),axis=2)
            assert not (changed&~allowed[y:y+256]).any()
            px+=int(changed.sum())
        assert px==sum(r['pixels'] for r in cells if r['region'][0]==file)
        report[file]=dict(before=file_hash(root/file),after=file_hash(path),
                          changed=px,bytes=path.stat().st_size,dimensions=im.size)
    proof=q.audit()
    (dest/'guard.json').write_text(encode(proof)+'\n')
    data=dict(actor=actor,registered=len(cells),routed=sum(len(r['aliases']) for r in cells),
              pages=report,head_local=proof['max_local'],head_raster=proof['max_raster'],
              locked=sum(r['locked'] for r in cells),cells=cells)
    (dest/'patch.json').write_text(encode(data)+'\n')
    print(actor,len(cells),'registered crops',data['routed'],'routed exposures',
          data['locked'],'protected pixels',min(c['prior_body_registration'] for c in cells),report)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for field in ('root','masters','prior','folder'):p.add_argument(field,type=Path)
    p.add_argument('actor')
    p.add_argument('dest',type=Path)
    create(**vars(p.parse_args()))
