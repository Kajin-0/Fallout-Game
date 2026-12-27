"""Match the accepted caravan hand in the original camera before exporting.

Keep the production texture recipe, joints, neutral and weights. Raw and
registered textile buffers are checked separately. No change to the live
walk, punch, dialogue or equipment banks.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from PIL import Image

from native_body import TILT
from native_reactions import Body
from native_export import save
from workwear_keys import reaction


HERE=Path(__file__).resolve().parents[2]
COSTUME='cc63d8fe920c8d9440ef211b9b558b253eb86c4da434c9b597eee4c36b3454ff'


def digest(data):
    return sha256(data).hexdigest()


def camera(q):
    cam=q.camera()
    from camera_city import lib,ptr
    from workwear import canvas
    # Same coordinates, color filter and immutable material used by
    # tools/city/female_bake.render(False, ...). The approved costume
    # was defined in object space before the half-turn to world space.
    cam.ppm=153
    cam.name='Source'
    cam.n=1056
    cam.space=np.empty((6,cam.n,cam.n,4),'uint8')
    cam.v=q.v.astype('f').copy()
    cam.v[:,2]-=cam.v[:,2].min()
    canvas(cam,lib,ptr)
    if digest(cam.tex)!=COSTUME:
        raise ValueError('Unverified workwear texture')
    cam.tex.flags.writeable=False
    return cam


def registered(im,x,y):
    a=Image.new('RGBA',(480,368))
    if min(240-x,320-y,240+x-im.width,48+y-im.height)<0:raise ValueError('Registration')
    a.paste(im,(240-x,320-y))
    return np.array(a,dtype='f')


def compare(cam,q):
    table=HERE/'engine/city-data.js'
    pages=json.loads(table.read_text().split('const cityFrames=')[1].strip()[:-1])
    bank=pages['Vault13Female']
    sheet=HERE/'art/city/Vault13Female.webp'
    page=Image.open(sheet).convert('RGBA')
    checks=[]
    for key,clip in q.clips.items():
        for i,m in enumerate(clip):
            full,trace=q.pose(m)
            tilt=TILT if key=='Walk' else 22.5
            for d,((im,cx,cy),shadow) in enumerate(cam.render(full,tilt)):
                ref=bank[key.lower()][i][d]
                x,y,w,h,ox,oy=ref[0]
                a=registered(im,cx,cy)
                b=registered(page.crop((x,y,x+w,y+h)),ox,oy)
                ma=a[:,:,3]>127
                mb=b[:,:,3]>127
                iou=float((ma&mb).sum()/(ma|mb).sum())
                color=float(abs((a-b)[ma&mb,:3]).mean())
                checks.append(dict(key=key,index=i,dir=d,mask_iou=iou,rgb_mae=color,
                                   head_local=trace['local'],head_raster=trace['raster']))
        print('Registered',key,len(clip),'frames',flush=True)
    if len(checks)!=102:raise ValueError('Incomplete controls')
    minimum=min(r['mask_iou'] for r in checks)
    peak=max(r['rgb_mae'] for r in checks)
    print('F04 minimum silhouette',minimum,'peak mean channel delta',peak,flush=True)
    if minimum<.985 or peak>2:raise ValueError('Check the live wardrobe and pivots')
    return dict(texture=COSTUME,sheet=digest(sheet.read_bytes()),table=digest(table.read_bytes()),views=checks)


def write(dest,cam,key,i,full,r):
    if (r['local']>1e-11 or r['raster']>5e-7 or r['border']>1e-10 or r['floor']<-.005
            or sum(r['crossings'].values()) or r['links_mm']>.01 or not r['planted']
            or max(r['drift_mm'].values())>5):
        raise ValueError(('Body check',key,i,r))
    r.update(tilt=22.5,views=[])
    for d,pair in enumerate(cam.render(full,22.5)):
        row=[]
        for layer,(image,x,y) in enumerate(pair):
            path=dest/f'{key}-{i:02d}-{d}-{layer}.png'
            image.save(path,compress_level=2)
            row.append([path.name,*image.size,x,y,digest(path.read_bytes())])
        r['views'].append(row)


def build(masters,dest,actions):
    if dest.exists() or dest.resolve().is_relative_to(masters.resolve()):
        raise ValueError('Use a fresh private directory')
    dest.mkdir(parents=True)
    actor='VaultFemale'
    rig=Body(masters,actor)
    q=rig.native
    cam=camera(q)
    source=masters/'reply-v4'/actor
    cfg=json.loads((source/'bind.json').read_bytes())
    profile=json.loads((masters/'edits-reply-v4'/(actor+'.json')).read_bytes())
    poses=source/'deltas.npz'
    if (profile['archive']!=cfg['source'] or q.controls['origin']!=cfg['source'] or
            cfg['names']!=rig.names or not np.array_equal(cfg['axes'],rig.axes) or
            digest(poses.read_bytes())!=cfg['world_delta_sha256']):
        raise ValueError('Incompatible registration')
    proof=dict(actor=actor,source=q.manifest(),ppm=cam.ppm,clips={})
    proof['production']=compare(cam,q)
    turns={};cues={}
    with np.load(poses) as packet:
        for key in actions:
            rows=proof['clips'][key]=[]
            spec=cfg['actions'][key]
            profile_key=profile['actions'][key]
            turns[key]=packet[key]
            cues[key]=(spec['ms'],spec['events'],spec['clock'])
            for i,m in enumerate(turns[key]):
                if not np.allclose(rig.key(key,profile_key['phase'][i],i),m,rtol=0,atol=1.e-10):
                    raise ValueError('Changed input pose')
                if key in ('Hit','Hit2'):
                    m=reaction(rig,key,i)
                    turns[key][i]=m
                    cues[key]=(spec['ms'],spec['events'],'Body correction. '+spec['clock'])
                full,r=rig.sample(m)
                write(dest,cam,key,i,full,r)
                rows.append(r)
            print(actor,key,len(rows),'keys',flush=True)
    if digest(cam.tex)!=COSTUME:raise ValueError('Material changed')
    q.assert_intact()
    save(dest/'controls',actor,rig.parent,rig.axes,turns,cues,cfg['source'],
         'Caravan hand in original city workwear. Inherited rigid head. Body poses only.')
    (dest/'report.json').write_text(json.dumps(proof,indent=1,allow_nan=False)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('dest',type=Path)
    p.add_argument('actions',nargs='+',choices=['Dodge','Hit','Hit2'])
    build(**vars(p.parse_args()))
