"""Recover held sockets from already reviewed native controls without a rebake."""
import argparse
import json
from pathlib import Path
import numpy as np

from native_transfer import Woman,digest_bytes,prop_model
from routes import library
from tracks import file_hash


def marks(w,banks,folders,out):
    records,_,names=banks
    roster={}
    for folder in folders:
        for index in sorted((folder/w.name).glob('*.json')):
            take=json.loads(index.read_bytes())
            key=take['key']
            if key.split('/')[0] in {'free','body','stick','hammer'}:
                continue
            roster[key]=(index,take)
    result={}
    for key,(index,take) in roster.items():
        if take['partial'] or take['albedo']!=w.texture or names.get(key)!=take['source']:
            raise ValueError('Incompatible plate '+key)
        sockets=[]
        verts=prop_model(key.split('/')[0])[0]
        for step,s in enumerate(take['samples']):
            i=s['source_key']
            m,row=records[key][i]
            if key.startswith('smg10/'):
                from shared_smg import presentation
                row=presentation(key,row)
            if key.startswith(('pistol/', 'pistol223/', 'plasmaPistol/')):
                from shared_pistol import presentation
                row=presentation(key,row)
            _,prop,proof=w.transfer(key,m,row)
            if prop is None:
                if take['props'][step] is not None:raise ValueError('Unexpected release')
                sockets.append({})
                continue
            prop[0][:,2]+=s['root_z']
            if digest_bytes(prop[0])!=take['props'][step]['xyz_hash']:
                raise ValueError('Held mesh mismatch '+key+' '+str(i))
            packed=np.array(row['prop'])
            origin=prop[0][0]-verts[0]@packed[3:].reshape(3,3).T
            data={'grip':origin.tolist()}
            for name in ('tip','muzzle','support','butt','mount'):
                point=row.get('points',{}).get(name)
                if point is not None:
                    data[name]=(np.array(point)+origin-packed[:3]).tolist()
            sockets.append(data)
        result[key]=dict(receipt=file_hash(index),sockets=sockets)
    w.q.assert_intact()
    out.mkdir(exist_ok=True,parents=True)
    (out/(w.name+'.json')).write_text(json.dumps(result,sort_keys=True))
    print(w.name,len(result),sum(len(d['sockets']) for d in result.values()),'verified keys')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('root','prior','rotary','dest'):
        p.add_argument(arg,type=Path)
    p.add_argument('folders',type=Path,nargs='+')
    p.add_argument('--workwear',action='store_true')
    a=p.parse_args()
    marks(Woman(a.root,a.workwear),library(a.root,a.prior,a.rotary),a.folders,a.dest)
