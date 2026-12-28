"""Reopen the independent blue and workwear performances in native axes.

Use the same proven source rig and joint order as the deployed city punch.
Retain the original stride camera and discrete support keys. Body registers
and packed checks are independent from the optional weapon transfers.
"""
import argparse
import json
from pathlib import Path
import numpy as np

from native_body import TILT
from native_transfer import Woman,digest_bytes
from action_bake import pack
from banks_io import HEADINGS
from tracks import encode,digest


def export(actor,folder,master,key):
    w=actor
    q=w.q
    poses=q.clips[key]
    el=TILT if key=='Walk' else 22.5
    block='133-'+('1' if key=='Walk' else '8')
    ms=[80]*8 if key=='Walk' else [86,87,87,76,85,85,85,85,84]
    if len(poses)!=len(ms):raise ValueError('Unexpected native key sequence')
    rows=[];tiles=[];stats=[]
    for index,t in enumerate(poses):
        v,r=q.pose(t)
        stats.append(dict(r,source_key=index,elevation=el))
        row=[]
        for d,((im,x,y),(sh,u,b)) in enumerate(w.camera.render(v,el)):
            shadow=dict(origin=[u,b],ppm=w.camera.ppm/2)
            cell=dict(origin=[x,y],view=HEADINGS[d],ppm=w.camera.ppm,shadow=shadow)
            row.append(cell)
            tiles.extend([(cell,im),(shadow,sh)])
        rows.append(row)
    q.assert_intact()
    if digest_bytes(w.camera.tex)!=w.texture:raise ValueError('Texture changed')
    signature=digest([w.texture,digest_bytes(np.asarray(poses)),el])
    out=folder/w.name
    ctrl=master/w.name
    for p in out,ctrl:p.mkdir(exist_ok=True,parents=True)
    stem='free-'+key
    atlas=pack(out/(stem+'-'+signature[:12]+'.webp'),tiles)
    trace=dict(actor=w.name,key='free/'+key,reference=block,source='native-'+key,signature=signature,
               revision=signature,sampled=list(range(len(poses))),head_local=max(v['local']for v in stats),
               head_raster=max(v['raster']for v in stats),minimum=min(v['floor']for v in stats),
               partial=False,guard=q.manifest(),samples=stats,albedo=w.texture,frames=rows,atlas=atlas,
               clock=dict(ms=ms,events={'3':'contact'} if key=='Punch' else {},source='Native city timing'))
    (out/(stem+'.json')).write_text(encode(trace)+'\n')
    np.savez_compressed(ctrl/(stem+'.npz'),pose=np.asarray(poses),names=np.array(w.n),
                        anchors=np.stack([w.anchor[k] for k in w.n]),head=np.array([r['matrix']for r in stats]))
    print(w.name,key,len(poses),trace['minimum'],trace['head_raster'],flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for item in ('root','folder','masters'):p.add_argument(item,type=Path)
    a=p.parse_args()
    for workwear in (False,True):
        actor=Woman(a.root,workwear)
        for key in ('Punch','Walk'):export(actor,a.folder,a.masters,key)
