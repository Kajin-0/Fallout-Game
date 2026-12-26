"""Small sleeve and glove rotations for three existing wipe performances.

The prop, firing hand, head, torso, feet, calendar and mesh are fixed. Only
the left clavicle through glove move. No fitting to any facial landmarks.
The accepted clip is retained separately. These are review-only studies.
"""
from argparse import ArgumentParser
from copy import deepcopy
from pathlib import Path
from time import monotonic
import numpy as np

from tracks import LockedRig,create,load_takes,save_master,revision,SCHEMA
from rig import rot
from gestures import collect
from dopesheet import clock

BASE='pistol/Idle'
KEY='pistol/Sleeve'
PROFILES={
    'Combat':{'3':[0,1.5],'4':[-1,4.2],'5':[-1.8,7.2],'6':[-1.7,6.3],'7':[-.6,2.5]},
    'Metal':{'1':[-3,3.5],'2':[-8.5,16.7],'3':[-7.2,14.7],'4':[-3.1,6.8],'5':[-.9,2.3]},
    'Jacket':{'1':[-1,1.4],'2':[-3.4,6.1],'3':[-1.8,3.1],'4':[-.4,1.]}
}


def rotate(m,index,z):
    transform=rot(z=z)
    part=m[index:12]
    base=part[0,:3,3].copy()
    part[:,:3,3]=(part[:,:3,3]-base)@transform.T+base
    part[:,:3,:3]=transform@part[:,:3,:3]


def sleeve(q,src,settings):
    out=[]
    schedule=clock(q.name,BASE,src)
    if len(src)!=11 or schedule.ms!=[105]*11:raise ValueError('Unexpected hold')
    for i,(pose,r) in enumerate(src):
        m=pose.astype('d')
        row=deepcopy(r)
        edits=settings.get(str(i))
        if edits:
            if not 0<i<10 or r['hands'][1]!='wipe':raise ValueError('Invalid wipe exposure')
            rotate(m,8,edits[0])
            rotate(m,10,edits[1])
            delta=m[11,:3,:3]@np.linalg.inv(pose[11,:3,:3].astype('d'))
            for tag in ['palm9','thumb9']:
                if tag in row['points']:
                    v=delta@(r['points'][tag]-pose[11,:3,3])
                    row['points'][tag]=(v+m[11,:3,3]).tolist()
            # The archived forearm cue is a joint, not a prop.
            row['points']['elbow9']=m[10,:3,3].tolist()
            row['points']['handB']=m[11,:3,3].tolist()
        assert np.array_equal(m[:8],pose[:8]) and np.array_equal(m[12:],pose[12:])
        assert row.get('prop')==r.get('prop') and row['hands']==r['hands']
        row.update(ms=105,event={0:'seat',2:'lift',5:'wipe',8:'release'}.get(i))
        out.append((m,row))
    return collect(out,'Original '+q.name+' sidearm. Left sleeve study')


def build(root,stage,name):
    start=monotonic()
    original=load_takes(root/'collection-5'/name)[BASE]
    q=LockedRig(root,name)
    tag=revision(original)
    ctl=create(root/('edits-'+stage)/(name+'.json'),
        dict(schema=SCHEMA,actor=name,base=tag,angles_deg=PROFILES[name]))
    if (ctl['base'],ctl['actor'],ctl['schema'])!=(tag,name,SCHEMA):
        raise ValueError('Changed rig or base')
    motion={KEY:sleeve(q,original,ctl['angles_deg'])}
    folder=root/stage/name
    folder.mkdir(parents=True,exist_ok=True)
    save_master(q,folder,{},motion,ctl,motion,{},start)


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    p.add_argument('actors',nargs='+')
    opt=p.parse_args()
    for name in opt.actors:build(opt.root,opt.stage,name)
