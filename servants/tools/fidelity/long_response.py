"""Retain both grips during the approved full-body front and rear reactions.

The same player clock has six exposures per impact. Only the first five
need an additional draw. The final exposure returns to the settled weapon
in the native selector. The shorter resident banks remain independent.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import numpy as np
from gestures import collect
from incoming import act
from tracks import LockedRig, encode, load_takes, revision, write_takes

FAMILIES=('pistol','huntingRifle','smg10','spear','knife','heavy','rocketLauncher')
SUITS=('Combat','Metal','Leather','Jacket')


def controls(actor, family, frame):
    """Use the accepted Vault clearances for the same projected body arc."""
    if family=='spear':
        yaw,tilt=[(30,11),(48,19),(44,17),(28,10),(14,4),
                  (11,0),(6,0),(6,0),(6,0),(14,0)][frame]
        return dict(left=12,right=yaw,shaft=tilt)
    if family=='heavy' and frame>=5:
        return dict(lift=8)
    if family=='smg10' and actor=='Metal' and frame<4:
        # Keep the magazine outside the raised knee of the fitted shell.
        return dict(left=12,right=(23,30,27,23)[frame])
    if family in ('pistol','knife','smg10','rocketLauncher'):
        return dict(left=12,right=(20 if frame<5 and family!='rocketLauncher' else 0))
    # The short existing rifle contact uses this suit's own elbow pole.
    return {}


def build(root, body, waist, shoulder, spear, output, actor, families, adjustments):
    q=LockedRig(root,actor)
    rig=load_takes(body/actor)
    carrying={'heavy':waist,'rocketLauncher':shoulder,'spear':spear}
    default=load_takes(root/'collection-5'/actor)
    takes={}
    meta={}
    for fam in families:
        pose=fam+('/Thrust' if fam=='knife' else '/Idle')
        idle=(load_takes(carrying[fam]/actor) if fam in carrying else default)[pose]
        original=idle[0]
        key=fam+'/Reel'
        settings=adjustments.get(actor,{}).get(fam,{})
        selected=[]
        samples=[]
        for name in ('free/Hit1','free/Hit2'):
            take=rig[name]
            if len(take)!=6:
                raise ValueError('Expected the six-key body')
            for i in range(5):
                index=len(samples)
                m,info=take[i]
                cue=deepcopy(settings.get(str(index),controls(actor,fam,index)))
                placed,row=act(q,key,original,(m,info),index,adjustment=cue)
                if not np.array_equal(placed[:4],m[:4]) or not np.array_equal(placed[12:],m[12:]):
                    raise ValueError('Changed a registered body track')
                samples.append((placed,row))
                selected.append(cue)
        clip=collect(samples,'Paired equipped reactions from the approved six-key body')
        clock=dict(ms=[1000/15]*10,original=[142,[6,7]],reference_ms=None,
                   events={'0':'front impact','5':'rear impact'},
                   exposures=[[0,1,2,3,4,None],[5,6,7,8,9,None]],
                   cadence='Player hit response at 15 Hz, last key in existing ready bank')
        meta[key]=dict(mode='settled grip',revision=revision(clip),controls=selected,
                       rest=pose,weapon=revision(idle),clock=clock,
                       body=[revision(rig[n]) for n in ('free/Hit1','free/Hit2')])
        takes[key]=clip
    target=output/actor
    if target.exists():
        raise FileExistsError(target)
    write_takes(target,takes)
    (target/'manifest.json').write_text(encode(dict(actor=actor,entries=meta))+'\n')
    print(actor,len(takes),'paired reactions',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','body','waist','shoulder','spear','output'):
        p.add_argument(k,type=Path)
    p.add_argument('actor',choices=SUITS)
    p.add_argument('families',nargs='+',choices=FAMILIES)
    p.add_argument('--overrides',type=Path)
    opts=vars(p.parse_args())
    overrides=opts.pop('overrides')
    build(**opts,adjustments=json.loads(overrides.read_bytes()) if overrides else {})
