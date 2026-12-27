"""Pose the project's independent canine and rat rigs in their own axes.

Read the protected production extraction. Re-evaluate accepted controllers
with a rigid inherited skull and export editable world deltas plus the
two native passes. Only a selected action enters a staged page.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np

from native_body import PPM, TILT
from native_reactions import Body
from native_export import save


# Dog reference 104, strip 10. The back and feet face opposite the camera
# on the E row. The source establishes an endpoint only. No fall clock.
# World XYZ rotations in degrees, in the order applied to each sub-chain.
REST = [
    ('thorax', [-6,0,-1]), ('neck', [-6,0,5]),
    ('foreR0', [18,5.143,-1]), ('foreR1', [24,-1,-1]), ('foreR2', [11,1,3]),
    ('foreL0', [32,-1,1]), ('foreL1', [21,-3,1]), ('foreL2', [22,1,1]),
    ('hindR0', [18,2.329,1]), ('hindR1', [-33,0,0]), ('hindR2', [20,-2,1]),
    ('hindL0', [31,-3,0]), ('hindL1', [-51,2,0]), ('hindL2', [21,1,0]),
    ('tail0', [-16,-19,3]), ('tail1', [-9,-1,0]), ('tail2', [-5,4,0]),
    ('tail3', [4,8,1]), ('tail4', [1,1,2]), ('tail5', [0,0,1]),
    ('pelvis', [0,90,-3])
]


def grounded(rig):
    rig.reset()
    for bone,turn in REST:
        rig.turn(bone,turn)
    q=rig.native
    # The collapsed trunk, not the protected head, defines ground.
    full,_=q.pose(rig.m)
    z=full[q.body,2].min()
    rig.m[:,:3,3]+=np.array([.128,0.,-z])
    full,audit=rig.sample(rig.m)
    support={}
    for name in ('thorax','pelvis','foreR2','hindR3','hindR0','tail3'):
        keep=(q.weights[:,q.names.index(name)]>.52)&~q.keep
        support[name]=float(full[keep,2].min()*1000)
    print('Ground clearance (mm)',support,flush=True)
    if min(support['thorax'],support['pelvis'])>5 or max(support['thorax'],support['pelvis'])>10:
        raise ValueError('Trunk lacks support')
    audit['support_mm']=support
    return full,audit


def write_pose(out,cam,name,k,full,report):
    if report['local']>1e-11 or report['raster']>5e-7 or report['border']>1e-10:
        raise ValueError('Head registration changed')
    if (report['floor']<-.005 or sum(report['crossings'].values()) or
            max(report['drift_mm'].values(),default=0)>.1 or report['links_mm']>.01):
        raise ValueError(('Contact, link or separation',name,k))
    report.update(tilt=float(TILT),views=[])
    for d,pair in enumerate(cam.render(full,TILT)):
        view=[]
        for layer,(im,x,y) in enumerate(pair):
            file=out/f'{name}-{k:02d}-{d}-{layer}.png'
            im.save(file,compress_level=2)
            view.append([file.name,*im.size,x,y,hashlib.sha256(file.read_bytes()).hexdigest()])
        report['views'].append(view)
    assert len(report['views'])==6 and all(len(v)==2 for v in report['views'])


def build(masters,dest,actor,actions):
    if dest.exists() or dest.resolve().is_relative_to(masters.resolve()):
        raise ValueError('Use a fresh private directory')
    if len(set(actions))!=len(actions):
        raise ValueError('Repeated action')
    dest.mkdir(parents=True)
    rig=Body(masters,actor)
    q=rig.native
    cam=q.camera()
    source=masters/'reply-v4'/actor
    cfg=json.loads((source/'bind.json').read_bytes())
    profile=json.loads((masters/'edits-reply-v4'/(actor+'.json')).read_bytes())
    data=source/'deltas.npz'
    if (profile['actor']!=actor or profile['archive']!=cfg['source'] or
            cfg['actor']!=actor or cfg['source']!=q.controls['origin'] or
            cfg['names']!=rig.names or not np.array_equal(cfg['axes'],rig.axes) or
            hashlib.sha256(data.read_bytes()).hexdigest()!=cfg['world_delta_sha256']):
        raise ValueError('Incompatible controls')
    turns={}
    cues={}
    proof={'actor':actor,'source':q.manifest(),'ppm':PPM[actor],'clips':{}}
    with np.load(data) as clips:
        for key in actions:
            rows=proof['clips'][key]=[]
            if key=='Back' and actor=='Dog':
                full,record=grounded(rig)
                write_pose(dest,cam,key,0,full,record)
                rows.append(record)
                turns[key]=rig.m.copy()[None]
                cues[key]=([1],{},'104 / 10. Single held view. No playback duration.')
            else:
                spec=cfg['actions'][key]
                turns[key]=clips[key]
                cues[key]=(spec['ms'],spec['events'],spec['clock'])
                for i,m in enumerate(turns[key]):
                    u=profile['actions'][key]['phase'][i]
                    if not np.allclose(rig.key(key,u,i),m,rtol=0,atol=1.e-10):
                        raise ValueError('Changed controller')
                    # The native rig's motion and protected head are
                    # re-evaluated against the exact registered source.
                    full,record=rig.sample(m)
                    if len(record['planted'])<2:raise ValueError('Missing paw evidence')
                    write_pose(dest,cam,key,i,full,record)
                    rows.append(record)
            print(actor,key,len(rows),'exposures',flush=True)
    q.assert_intact()
    save(dest/'controls',actor,rig.parent,rig.axes,turns,cues,cfg['source'],
         'Independent body controls. Head is inherited rigidly. See registered event mapping.')
    (dest/'report.json').write_text(json.dumps(proof,indent=1,allow_nan=False)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('dest',type=Path)
    p.add_argument('actor',choices=['Dog','Rat'])
    p.add_argument('actions',nargs='+')
    build(**vars(p.parse_args()))
