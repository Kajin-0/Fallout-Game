"""Four exposures on an unchanged registered body.

The last exposure on both supplied strips is the sixth view of the
corresponding still. Use a single spread parameter on the 28 degree world
plane. The stain is clipped to the registered final material and its
existing per-heading footprint. No face, skin or shadow raster is changed.
"""
import argparse
from copy import deepcopy
from pathlib import Path
from time import monotonic
import json

import numpy as np
from PIL import Image
from action_bake import pack
from banks_io import Runtime,HEADINGS
from body_motion import Take
from camera5 import basis
from registered_views import Archive
from tracks import LockedRig,create,save_master,load_takes,encode,digest,file_hash,revision

# Unchanged poses and the exact ground dispatch from engine/male.js.
STATES={'body/BleedBack':('body/Supine','wound',25,124),
        'body/BleedChest':('body/Pool','body/Pool:0',26,125)}


def sources(a,key):
    _,_,strip,poses=STATES[key]
    end=a.low(142,strip,3,5)
    end=end.crop(end.getbbox())
    hits=[]
    for d in range(6):
        still=a.low(142,poses,0,d)
        still=still.crop(still.getbbox())
        if still.size==end.size and still.tobytes()==end.tobytes():hits.append(d)
    if hits!=[5]:raise ValueError('Heading not uniquely anchored')
    # Original palette. Preserve a count, never infer the hidden fraction.
    # Reddish trim and small bits of skin can survive this mask.
    pixels=[]
    for i in range(4):
        r,g,b,t=np.asarray(a.low(142,strip,i,5)).transpose(2,0,1)
        red=(r>1.8*g)&(r>1.8*b)&(r<180)&(t>120)
        pixels.append(int(red.sum()))
    if min(np.diff(pixels))<=0:raise ValueError('Non-monotone source')
    return dict(sheet=142,block=strip,last_same_trimmed_rgba=poses,view_index=5,
                label='NW inferred',visible_colour_pixels=pixels,reference_ms=None)


def sample(game,key,d,settings):
    pose,ref,*_=STATES[key]
    page=game.humanSheets[-2]
    x,y,w,h,u,v=game.humanGround[ref][d]
    layer=np.asarray(game.page(page).crop((x,y,x+w,y+h)))
    # Positions of stored floor texels, using the original raster convention.
    yy,xx=np.indices((h,w))
    plane=np.stack((xx-u,yy-v),-1)/127.5
    st=plane@np.linalg.inv(basis(28)[1][d,:,:2]).T
    a,b=(st-settings['centre_m']).transpose(2,0,1)
    angle=np.arctan2(b,a)
    distance=np.hypot(a,b/settings['ratio'])
    arrival=distance*(1+.052*np.sin(angle*7+1.4)+.036*np.cos(angle*11))
    # Occlusion estimate for a coverage diagnostic. This never modifies the actor.
    im,ox,oy,density=game.cell('Vault',pose,0,d)
    xy=np.rint(plane*density+[ox,oy]).astype(int)
    i,j=xy.transpose(2,0,1)
    valid=(i>=0)&(j>=0)&(i<im.width)&(j<im.height)
    cover=np.zeros_like(valid)
    cover[valid]=np.asarray(im)[j[valid],i[valid],3]>127
    return dict(layer=layer,visible=~cover,arrival=arrival,origin=[u,v])


def reveal(item,radius):
    layer=item['layer'].copy()
    if radius is not None:
        f=np.clip((radius-item['arrival'])*115+.5,0,1)
        f=f*f*(3-2*f)
        layer[:,:,3]=np.rint(layer[:,:,3]*f).astype('uint8')
        layer[layer[:,:,3]==0]=0
    return layer


def bake(game,key,settings,source):
    field=[sample(game,key,d,settings) for d in range(6)]
    cue=field[5]
    counts=source['visible_colour_pixels']
    mask=cue['visible']&(cue['layer'][:,:,3]>127)
    observed=cue['arrival'][mask]
    # Calibrate a common world travel distance from the one observed view.
    radii=[float(np.quantile(observed,n/counts[-1])) for n in counts[:-1]]+[None]
    if 'radius_m' in settings:radii=settings['radius_m']
    if len(radii)!=4 or radii[-1] is not None or min(np.diff([0]+radii[:-1]))<=0:
        raise ValueError('Unordered pool phases')
    atlas=[]
    frames=[]
    last=[None]*6
    for radius in radii:
        cells=[]
        for d,item in enumerate(field):
            pixel=reveal(item,radius)
            if last[d] is not None and (last[d]>pixel[:,:,3]).any():
                raise ValueError('Retreating edge')
            last[d]=pixel[:,:,3]
            visible=np.count_nonzero((pixel[:,:,3]>127)&item['visible'])
            rec=dict(origin=item['origin'],ppm=127.5,view=HEADINGS[d],visible=int(visible),
                     area=int((pixel[:,:,3]>127).sum()))
            if radius is None and not np.array_equal(pixel,item['layer']):
                raise ValueError('Terminal floor changed')
            atlas.append((rec,Image.fromarray(pixel)))
            cells.append(rec)
        frames.append(cells)
    return radii,atlas,frames


def build(folder,archive,game_root,stage):
    started=monotonic()
    m=folder/'masters'
    dest=m/stage/'Vault'
    target=folder/'bakes'/stage/'Vault'
    for p in (target,dest):p.mkdir(exist_ok=True,parents=True)
    a=Archive(folder/'reference',archive)
    game=Runtime(game_root)
    q=LockedRig(m,'Vault')
    db=load_takes(m/'actions-v9/Vault')
    params=create(m/('edits-'+stage)/'floor.json',dict(
        ms=[110,110,130,770],holds={
            'body/BleedBack':dict(centre_m=[-.077,-.475],ratio=.887),
            'body/BleedChest':dict(centre_m=[.032,.247],ratio=1.23)}))
    settings=params['holds']
    controls={}
    plates={}
    tracks={}
    for key,(pose,_,*_) in STATES.items():
        src=sources(a,key)
        radii,atlas,frames=bake(game,key,settings[key],src)
        controls[key]=dict(settings=settings[key],source=src,radius_m=radii,
                           registration=pose,base=revision(db[pose]))
        plates[key]=atlas,frames
        t=db[pose]
        rows=[]
        for i,(radius,ms) in enumerate(zip(radii,params['ms'],strict=True)):
            meta=deepcopy(t.meta[0])
            assert meta['elevation']==28
            meta.update(ms=ms,radius_m=radius,event='hold' if i==3 else 'spread' if i==0 else None)
            rows.append(meta)
        tracks[key]=Take(np.repeat(t.pose[:1],4,axis=0),rows,'Fixed game hold and growing floor')
    save_master(q,dest,{},tracks,controls,tracks,{},started)
    audit=json.loads((dest/'manifest.json').read_text())
    for key,(pose,ref,*_) in STATES.items():
        entry=audit['entries'][key]
        proof=dict(ground=file_hash(game.root/game.humanSheets[-2]),source=file_hash(Path(__file__)),
                   control=controls[key],revision=entry['revision'])
        token=digest(proof)
        atlas,frames=plates[key]
        name=key.replace('/','-')
        page=pack(target/(name+'-'+token[:12]+'.webp'),atlas)
        data=dict(verification=proof,actor='Vault',key=key,revision=entry['revision'],atlas=page,
                  head_local=audit['face_gate']['max_local'],head_raster=audit['face_gate']['max_raster'],
                  clock=entry['clock'],signature=token,frames=frames,floor_only=True,base=pose,ground=ref)
        (target/(name+'.json')).write_text(encode(data)+'\n')
        print(key,controls[key]['source'],controls[key]['radius_m'])
        print('Visible area above half coverage')
        print(np.array([[p['visible'] for p in f] for f in frames]).T)
    q.audit()


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ['folder','archive','game_root']:p.add_argument(k,type=Path)
    p.add_argument('stage')
    build(**vars(p.parse_args()))
