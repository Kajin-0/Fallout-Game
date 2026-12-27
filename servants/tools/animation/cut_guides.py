"""Two independent articulated carriers for the waist separation study.

The original terminal sidecar retains the complete lower solve, ballistic
placement and support poses. Only the exposed limbs appear as controls.
The torso and pelvis carriers coincide up to the separation event.
"""
import numpy as np

from body_motion import rigid_matrix
from native_export import read,save


def export(root,out):
    stage='endings-v1'
    source=root/'masters'/stage/'Vault'
    rest=read(source/'rest.json')
    manifest=read(source/'manifest.json')
    metadata=read(source/'takes.json')
    names=rest['names']
    parents={k:names[p] if p!=-1 else None for k,p in zip(names,rest['parents'])}
    if names[:4]!=['pelvis','torso','neck','head'] or names[12]!='thigh.R':
        raise ValueError('Unexpected master')
    bind=np.array(rest['bind'])
    parents['upperCarrier']=None
    parents['torso']='upperCarrier'
    axes=np.concatenate((bind,bind[:1]))
    clips={}
    clocks={}
    with np.load(source/'poses.npz') as data:
        for key,raw in data.items():
            clip=key.split('/')[-1]
            saved=read(root/'bakes'/stage/'Vault'/(key.replace('/','-')+'.json'))
            if saved['revision']!=manifest['entries'][key]['revision']:raise ValueError('Stale plate')
            samples=[]
            for i,(frame,row) in enumerate(zip(raw,metadata[key]['meta'])):
                lower=rigid_matrix(frame,bind)
                upper=lower
                if 'top' in row:
                    if i<3 or row['upper_source']!=2:raise ValueError('Unknown release')
                    upper=np.asarray(row['top'])@rigid_matrix(np.array(row['upper_pose']),bind)
                result=np.concatenate((lower[:1],upper[1:12],lower[12:],upper[:1]))
                if np.max(abs(result[3]-np.array(saved['samples'][i]['head'])))>1.e-6:
                    raise ValueError('Mismatch against rendered head')
                samples.append(result)
            clips[clip]=np.stack(samples)
            c=saved['clock']
            clocks[clip]=(c['ms'],c['events'],c['source'])
    save(out,'VaultCut',parents,axes,clips,clocks,manifest['face_gate']['source'],
         'Upper carrier follows the pelvis through key 2. Upper arms relax during free flight. '
         'Use the original separation sidecars for waist partition, ballistic envelope and pools.')
