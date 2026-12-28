"""Register the existing workman's body against exact issued pose views.

No head assets are created or changed. Read-only per-pose matrices decide
whether the project's existing six projections can be used unchanged.
"""
import argparse
import base64
import json
import os
from pathlib import Path
import struct
import zlib

import numpy as np

from body_spans import ShellRig, projected_masks, ownership
from style_index import fields, plain, checksum

ACTOR='Peasant'
VIEW_SOURCE='Jacket'
FALLS=['Back','Supine','RiseBack','Forward','Prone','Pool','RiseChest','Chest']


def table(text,key):
    return json.JSONDecoder().raw_decode(text.split('const '+key+'=',1)[1])[0]


def controls(root,original,name):
    pose=original/(name+'-keys.npz')
    info=json.loads((original/(name+'-motion.json')).read_bytes())
    with np.load(root/'registered'/(name+'.npz')) as f:
        inverse=np.linalg.inv(f['bind'][3].astype(float))
    with np.load(pose) as poses:
        for clip in FALLS:
            key='body/'+clip
            for i,(m,meta) in enumerate(zip(poses[key],info[key],strict=True)):
                yield key,i,m,meta,m[3]@inverse
    run=json.loads((root/'controls'/(name+'-run.json')).read_bytes())['free']
    with np.load(root/'controls'/(name+'-run.npz')) as poses:
        for i,(m,meta) in enumerate(zip(poses['free_mat'][:20],run[:20],strict=True)):
            yield 'free/Run',i,m,meta,m[3]@inverse


def build(root,source,output,only):
    original=Path(os.environ['O'])
    text=(source/'engine/frames.js').read_text()
    catalog=fields((source/'engine/identity-data.js').read_text())
    old=catalog['identityIndex']
    banks={run:(table(text,prefix+'Cells' if run else 'humanFrames')[ACTOR],
                table(text,prefix+'Sheets')) for run,prefix in [(True,'run'),(False,'human')]}
    rig=ShellRig(root,ACTOR)
    blob=bytearray()
    out={}
    proof=[]
    with projected_masks(root) as masks:
        flags=ownership(rig,masks)
        moves=controls(root,original,ACTOR)
        refs=controls(root,original,VIEW_SOURCE)
        for (k,i,m,meta,head),(other,j,_,row,prior) in zip(moves,refs,strict=True):
            if only and k not in only:continue
            pose=k+':'+str(i)
            if k!=other or i!=j or meta.get('elevation',22.5)!=row.get('elevation',22.5):
                raise ValueError('Different exposure or camera '+pose)
            diff=float(np.max(np.abs(head[:3,:3]-prior[:3,:3])))
            if diff>5e-6 or pose in old[ACTOR]:
                raise ValueError('Incompatible or duplicate '+pose)
            ids=old[VIEW_SOURCE][pose][::2]
            if len(ids)!=6 or max(ids)>=catalog['terminalHeadStart']:
                raise ValueError('Unknown orientation '+pose)
            run=k=='free/Run'
            atlas,pages=banks[run]
            cells=atlas['free' if run else k][i]
            rects=[[(source/pages[c[0]]).resolve(),*c[1:7]] for c in cells]
            if len(rects)!=6:raise ValueError('Missing view')
            index=[]
            counts=[]
            for d,(rgba,pivot,layers,parts) in enumerate(masks.project(rig,pose,m,meta,127.5,rects,flags)):
                remove,near,exposed=layers
                _,_,_,w,h,*_=rects[d]
                if rgba.shape!=(h,w,4) or (remove&near).any():
                    raise ValueError('Layer bounds '+pose)
                if not remove.any() or not (0<=pivot[0]<w and 0<=pivot[1]<h):
                    raise ValueError(('Missing placement',pose,d,pivot,w,h))
                raw=masks.encode(layers,pivot,127.5)
                x,y,scale=struct.unpack_from('<HHH',raw)
                if scale!=510 or max(abs(x/16-pivot[0]),abs(y/16-pivot[1]))>.032:
                    raise ValueError('Density or accuracy '+pose)
                index.extend([ids[d],len(blob)])
                blob.extend(raw)
                counts.append([int(a.sum()) for a in layers])
            metric=rig.metrics[-1]
            if metric['local']>1e-8 or metric['raster']>1e-5:
                raise ValueError('Head drift '+pose)
            out[pose]=index
            proof.append(dict(pose=pose,rotation=diff,local=metric['local'],raster=metric['raster'],pixels=counts))
            if not i:print(k,len(blob),flush=True)
    record=dict(issued=checksum(source/'engine/identity-data.js'),frames=checksum(source/'engine/frames.js'),
                evidence=proof,index=out,stream=base64.b64encode(zlib.compress(blob,9)).decode())
    with output.open('x') as f:f.write(plain(record)+'\n')
    print(len(out),'registered poses',len(blob),'bytes',max(q['local']for q in proof))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for name in ['root','source','output']:p.add_argument(name,type=Path)
    p.add_argument('only',nargs='*')
    build(**vars(p.parse_args()))
