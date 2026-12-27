"""Resolve only the established six-view appearance records.

The existing identity atlas is read-only. Use the actual accepted numeric pose
index to recover its orientation lattice. An orientation is admitted only when
all six pivot coordinates, densities and layers agree with the original body
bank. No face geometry is generated, fitted or sampled by this module.
"""
import argparse
import base64
import json
from pathlib import Path
import os
import struct
import zlib

import numpy as np
from scipy.spatial import cKDTree
from camera5 import basis
from tracks import encode,file_hash

# Same anchor and registration offsets as identity/masks.py, in metres.
PIVOT = [-.002,.025,1.66]
OFFSET = {'Vault':[0,0,0],'Metal':[.006,.011,.001],'Leather':[0,.012,0],
          'Jacket':[0,-.009,.007],'Combat':[0,0,0]}


def view(elevation):
    z, p = basis(elevation)
    return np.concatenate((p,z[:,None,:]),1)


def field(text,name):
    prefix='const '+name+'='
    return json.loads(next(line[len(prefix):-1] for line in text.splitlines() if line.startswith(prefix)))


def read_game(folder):
    file=folder/'engine/identity-data.js'
    text=file.read_text()
    sources=field(text,'identitySources')
    raw=zlib.decompress(base64.b64decode(field(text,'identitySpans')))
    if sources!=['art/identity/'+tag+'.webp' for tag in 'ABCD']:
        raise ValueError('Unsupported project appearance sources')
    receipt={path:file_hash(folder/path) for path in [*sources,'engine/identity-data.js','engine/identity.js']}
    return field(text,'identityIndex'),raw,field(text,'terminalHeadStart'),receipt


def calibration(folder, archive):
    records,raw,limit,frozen=read_game(folder)
    lattice={}
    accepted={}
    for actor,p in OFFSET.items():
        anchor=np.array(PIVOT)+p
        with np.load(archive/(actor+'.npz')) as arrays:
            b=np.linalg.inv(arrays['bind'][3].astype(float))
        rects=json.loads((archive/(actor+'-table.json')).read_bytes())
        meta=json.loads((archive/(actor+'-motion.json')).read_bytes())
        ppm=191.25 if actor=='Vault' else 127.5
        residual=[]; rejected=0
        with np.load(archive/(actor+'-keys.npz')) as tracks:
            for k in tracks.files:
                if k not in rects or k.startswith('body/'):continue
                for i,m in enumerate(tracks[k]):
                    name=k+':'+str(i)
                    if name not in records[actor]:continue
                    reg=records[actor][name]
                    ids=tuple(reg[::2])
                    if len(ids)!=6 or min(ids)<0 or max(ids)>=limit:continue
                    cam=view(meta[k][i].get('elevation',22.5))
                    matrix=m[3] @ b
                    point=matrix[:3,:3] @ anchor+matrix[:3,3]
                    xy=(cam @ point)[:,:2]*ppm+np.array([cell[5:7] for cell in rects[k][i]])
                    src=np.array([struct.unpack_from('<HHH',raw,at) for at in reg[1::2]])
                    error=np.max(abs(src[:,:2]/16.-xy))
                    if error>.032 or (src[:,2]!=round(4*ppm)).any():
                        rejected+=1
                        continue
                    residual.append(float(error))
                    rot=cam[0] @ matrix[:3,:3]
                    if abs(np.linalg.det(rot)+1)>.0001:raise ValueError('Non-rigid donor')
                    lattice.setdefault(ids,[]).append((rot,actor,name))
        if not residual:raise ValueError('No accepted orientations for '+actor)
        accepted[actor]=dict(keys=len(residual),skipped=rejected,worst_source_pixels=max(residual))
    stable=[]
    for ids,samples in lattice.items():
        rot,actor,pose=samples[0]
        err=max(np.linalg.norm(m-rot) for m,_,_ in samples)
        if err<.003:
            stable.append(dict(ids=ids,matrix=rot.tolist(),actor=actor,pose=pose,consistency=err))
    if not stable:raise ValueError('No confirmed orientation groups')
    return dict(frozen=frozen,calibration=accepted,groups=stable,rejected_groups=len(lattice)-len(stable))


class ViewSet:
    def __init__(self, record):
        self.rows=record['groups']
        self.tree=cKDTree(np.array([r['matrix'] for r in self.rows]).reshape(-1,9))

    def resolve(self,matrix,elevation):
        target=view(elevation)[0] @ matrix[:3,:3]
        distance,i=self.tree.query(target.ravel())
        # Chordal distance between two approved camera bases, converted
        # back to the rigid rotation angle. One selection covers all views.
        angle=2*np.rad2deg(np.arcsin(min(1,distance/(2*np.sqrt(2)))))
        return int(i),float(angle),self.rows[i]['ids']


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('output',type=Path)
    opts=p.parse_args()
    result=calibration(Path.cwd(),Path(os.environ['O']))
    with opts.output.open('x') as f:f.write(encode(result)+'\n')
    print(len(result['groups']),result['rejected_groups'],result['calibration'])
