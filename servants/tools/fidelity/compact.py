"""The ten exposed SMG stow poses from Vault 142 / 70.

The visible receiver and magazine change direction around the trigger guard
during withdrawal. Keep the fingers and wrist on the existing hand track.
All transformations are rigid 3D transforms around the actual prop loop.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path

import numpy as np
from project_rig import LockedRig
from stowing import spin
from tracks import encode, load_takes, revision, write_takes

KEY = 'smg10/Unequip'
# Inferred pitch relative to each of the supplied SMG hand placements.
PITCH = [0,0,-39,-106,-162,-260,-340,-360,-360,0]
BANK = [0,0,0,-11,-29,-43,-16,0,0,0]


def solve(root, source, out, actor, controls):
    q = LockedRig(root, actor)
    original = load_takes(source/actor)[KEY]
    meta = json.loads((source/actor/'manifest.json').read_text())['entries'][KEY]
    path = deepcopy(controls.get('common', dict(pitch=PITCH, bank=BANK)))
    for name,values in controls.get(actor, {}).items():
        for j,degrees in values.items():
            path[name][int(j)]=degrees
    if len(original)!=10 or path['pitch'][0] or path['pitch'][-1]:
        raise ValueError('Unexpected strip')
    take = deepcopy(original)
    for i,(pose,row) in enumerate(take):
        angle = path['pitch'][i]
        if angle%360 == 0:
            continue
        q.restore(KEY,i,pose,row)
        spin(q,angle,path['bank'][i])
        _,handle,axis=q.prop
        row['prop'] = [*handle.tolist(), *axis.ravel().tolist()]
        for name in ['pivot','muzzle','butt']:
            row['points'][name]=q.notes[name].tolist()
        row['spin'] = dict(hand=(q.frames[5].T @ (q.notes['pivot']-q.p[7])).tolist(),prop=[0.,.047,.022])
    if not np.array_equal(take.pose,original.pose):
        raise ValueError('Body and hand placements are locked')
    dest=out/actor
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,{KEY:take})
    entry=dict(mode='SMG stow',source=revision(original),revision=revision(take),
               clock=meta['clock'],original=[142,70],controls=path)
    (dest/'manifest.json').write_text(encode(dict(actor=actor,entries={KEY:entry}))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('root','source','out'):
        p.add_argument(name,type=Path)
    p.add_argument('actors',nargs='+')
    p.add_argument('--controls',type=Path)
    args=p.parse_args()
    controls=json.loads(args.controls.read_text()) if args.controls else {}
    for actor in args.actors:solve(args.root,args.source,args.out,actor,controls)
