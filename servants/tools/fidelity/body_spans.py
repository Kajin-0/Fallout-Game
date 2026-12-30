"""Reproject current-game body stencils for the registered poses.

Only body masks and existing atlas references are output. Consume the full
locked mesh through the same rig used at bake time. Use the installed
identity renderer for coverage, clipping and skin ownership. Run in a
dedicated single-threaded process per actor. Never regenerate a head bank.
"""
import argparse
import base64
from contextlib import contextmanager
import json
import os
from pathlib import Path
from types import SimpleNamespace
import zlib

import numpy as np
import hands
from prop_registry import attachment
from components import bind
from head_views import ViewSet, read_game
from pauldron import ShellRig
from props import equipment
from selection import selected, sources
from style_index import gesture_slots, same_gesture
from tracks import digest, encode, file_hash, load_takes, revision


@contextmanager
def projected_masks(root):
    # masks.project obtains its triangle stream through masks.geometry.
    # Supply the approved, already posed vertices in place of the legacy
    # weighted-body builder. No atlas is opened for writing.
    os.environ.setdefault('R10',str(root))
    import masks
    old,mats=masks.geometry,masks.Q
    try:
        masks.Q=root/'kit'
        masks.geometry=triangles
        yield masks
    finally:
        masks.geometry=old
        masks.Q=mats
        masks.sheet.cache_clear()


def ownership(q, masks):
    s=q.source
    if q.name=='Vault':
        with np.load(q.root/'registered/Vault-skin.npz') as src:
            w=src['weights']
    else:
        w=s.weights
    # Read-only material classification in the bind pose. These labels
    # are used solely to locate the game's layer edges, never as a skin.
    w.flags.writeable=False
    return masks.material(SimpleNamespace(v=s.v,uv=s.uv,w=w,faces=s.faces,name=q.name))


def triangles(q,key,m,meta,flags):
    clip,idx=key.split(':')
    q.restore(clip,int(idx),m,meta)
    q.accessory=getattr(q,'issued_prop',None) or attachment(clip.split('/')[0])
    bind(q,meta)
    v=q.deform()
    h,t,_=hands.combine(q)
    groups=[v,h]
    faces=[q.faces,t+len(v)]
    materials=[flags,np.full(len(t),5 if q.name in ('Vault','Metal') else 6,'i')]
    if q.prop is not None:
        prop,fs,_=equipment(q)
        groups.append(prop)
        faces.append(fs+len(v)+len(h))
        materials.append(np.full(len(fs),6,'i'))
    return np.vstack(groups).astype('f'),np.vstack(faces).astype('i'),np.r_[np.concatenate(materials),-1]


def build(root, rows, banks, atlas, target, camera, actor, only):
    record=json.loads(camera.read_text())
    angles=ViewSet(record)
    if read_game(Path.cwd())[-1]!=record['frozen']:
        raise ValueError('Project appearance data has changed')
    q=ShellRig(root,actor)
    unarmed=None
    target=target/actor
    target.mkdir(parents=True,exist_ok=True)
    with projected_masks(root) as masks:
        flags=ownership(q,masks)
        tools=[file_hash(Path(path)) for path in (__file__,masks.__file__,camera)]
        for directory, keys in selected(rows,actor).items():
            group=[k for k in keys if not only or k in only]
            if not group:continue
            takes=load_takes(banks[directory]/actor)
            for k in group:
                name=k.replace('/','-')+'.json'
                plate=atlas/actor/name
                dest=target/name
                receipt=json.loads(plate.read_text())
                page=(plate.parent/receipt['atlas']['file']).resolve()
                take=takes[k]
                if (revision(take)!=receipt['revision'] or receipt['partial'] or
                        receipt['actor']!=actor or file_hash(page)!=receipt['atlas']['sha256'] or
                        receipt['verification']['weights']!=q.body_weights or receipt['key']!=k or
                        receipt['head_local']>1e-8 or receipt['head_raster']>1e-5):
                    raise ValueError('Different body surface, atlas or action revision')
                if k == "smg10/Inspect":
                    from shared_smg import land_inspection
                    take = land_inspection(take)
                q.issued_prop=None
                issue=receipt['verification'].get('equipment')
                if issue:
                    import ordnance
                    from verify_props import fingerprint
                    family=k.split('/')[0]
                    if (file_hash(Path(ordnance.__file__))!=issue['recipe'] or
                            fingerprint(ordnance.model(family))!=issue['models'][family]):
                        raise ValueError('Different rigid equipment for the appearance pass')
                    q.issued_prop=ordnance.equipped
                signature=digest([file_hash(plate),tools])
                if dest.exists():
                    if json.loads(dest.read_text())['signature']==signature:continue
                    raise ValueError('Move to a new private output for changed stencils')
                data=bytearray()
                poses={}
                info=[]
                for i,((m,row),frame) in enumerate(zip(take,receipt['frames'],strict=True)):
                    token=k+':'+str(i)
                    rects=[[page,*c['rect'],*c['origin']] for c in frame]
                    ppm=191.25 if actor=='Vault' else 127.5
                    if len(rects)!=6 or any(cell['ppm']!=ppm for cell in frame):
                        raise ValueError('Use the native registration density')
                    matrix=m[3] @ q.bind[3]
                    group_id,angle,ids=angles.resolve(matrix,row.get('elevation',22.5))
                    pairs=[]
                    sizes=[]
                    for d,(_,center,layers,_) in enumerate(masks.project(q,token,m,row,ppm,rects,flags)):
                        raw=masks.encode(layers,center,ppm)
                        if int.from_bytes(raw[4:6],'little')!=ppm*4:raise ValueError('Density changed')
                        remove,near,skin=layers
                        if actor!='Combat' and not remove.any():raise ValueError('Unresolved coverage')
                        if actor=='Combat' and remove.any():raise ValueError('Historic helmet at risk')
                        if (remove & near).any():raise ValueError('Foreground occluded')
                        sizes.append([int(r.sum()) for r in layers])
                        pairs.extend([int(ids[d]),len(data)])
                        data.extend(raw)
                    metric=q.metrics[-1]
                    if (metric['local']>1e-8 or metric['raster']>1e-5 or
                            abs(metric['height']-receipt['samples'][i]['height'])>1e-8):
                        raise ValueError('Registration from a different body or pose')
                    poses['@'+token]=pairs
                    info.append(dict(group=group_id,rotation_deg=angle,sizes=sizes,local=metric['local']))
                q.audit()
                mus=max(r['rotation_deg'] for r in info)
                record=dict(key=k,actor=actor,signature=signature,plate=file_hash(plate),views=file_hash(camera),
                            samples=info,index=poses,max_rotation=mus,
                            data=base64.b64encode(zlib.compress(data,6)).decode())
                if same_gesture(actor,k):
                    # This performance uses exactly the established numeric
                    # head rotation in each frame. The nearest weapon view
                    # can differ considerably for a recoil or a high kick.
                    if unarmed is None:
                        unarmed=load_takes(root/'collection-5'/'Vault')
                    slots=gesture_slots(k)
                    moving=[i for i,slot in enumerate(slots) if slot is not None]
                    if k.endswith(('/Reel','/React')):
                        donors=[unarmed['free/Hit1'],unarmed['free/Hit2']]
                        source_pose=np.concatenate([t.pose[:5] for t in donors])
                        source_ids=[revision(t) for t in donors]
                    else:
                        source_pose=unarmed[k].pose
                        source_ids=revision(unarmed[k])
                    if len(take)!=len(slots) or len(source_pose)!=len(moving):
                        raise ValueError('Unexpected engagement key count')
                    if k.endswith('/React') and not np.array_equal(take.pose[moving,3],source_pose[:,3]):
                        raise ValueError('Different Vault impact transform')
                    error=float(np.max(np.abs(take.pose[moving,3,:3,:3]-source_pose[:,3,:3,:3])))
                    if error>5.e-6 or any(r.get('elevation',22.5)!=22.5 for r in take.meta):
                        raise ValueError('No identical accepted orientation')
                    record.update(numeric=slots[0],rotation_error=error,angles_from=source_ids)
                tmp=dest.with_suffix('.new')
                tmp.write_text(encode(record)+'\n')
                tmp.replace(dest)
                print(actor,k,len(poses),len(data),round(mus,3),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for field in ('root','table','atlas','dest','views'):
        p.add_argument(field,type=Path)
    p.add_argument('--bank',nargs=2,required=True,action='append')
    p.add_argument('--actors',nargs='+',required=True)
    p.add_argument('--keys',nargs='+')
    args=p.parse_args()
    selection=json.loads(args.table.read_text())
    for name in args.actors:
        build(args.root,selection,sources(args.bank),args.atlas,args.dest,args.views,name,args.keys)
