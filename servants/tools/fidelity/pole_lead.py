"""Recreate the raised right knee and lead foot of original row 56.

The original registered head, both grips, cuff correctives, shaft transform
and strike point are untouched. The ankle targets are in local metres.
The tilted rear boot pivots around its own sole. No world-space travel.
"""
from copy import deepcopy
from pathlib import Path
import argparse
import json
import numpy as np
from rig import rot
from tracks import LockedRig, load_takes, write_takes, revision, encode
from gestures import collect

# Load, lift, extend, plant, hold, recover. Row eight is the shared Ready.
# Columns x, y, clearance, pitch, yaw. Original end keys are copied verbatim.
LEAD = [None,
    (.190, .185, .175, -12, 5),
    (.145, .365, .266, -21, 7),
    (.174, .655, .000,   0, 1),
    (.174, .655, .000,   0, 1),
    (.164, .450, .000,   0, 2),
    (.147, .255, .147, -13, 5),
    (.187, .015, .044,  -6, 3), None]
REAR = [None,
    (-.213,  .065, 0,   0,  7),
    (-.213,  .065, 0,   0,  7),
    (-.175, -.335, 0, -26, 14),
    (-.175, -.335, 0, -26, 14),
    (-.184, -.219, 0, -17, 14),
    (-.193, -.090, 0,  -8, 10),
    (-.213,  .033, 0,  -3,  8), None]
KEYS = ('spear/Thrust','spear/Low','spear/Near')
ACTORS = ('Vault','Combat','Metal','Leather','Jacket')


def derive(q, parent, key, offsets):
    output = []
    stats = []
    soles = {j:q.w[:,j+2:j+4].sum(1) > .65 for j in (12,16)}
    if len(parent) != len(LEAD):
        raise ValueError('Unregistered spear cycle')
    for i,(m,row) in enumerate(parent):
        meta = deepcopy(row)
        if not LEAD[i]:
            output.append((m.copy(),meta))
            continue
        q.restore(key,i,m,row)
        q.stored = None
        joints = []
        for j,control in ((12,LEAD[i]),(16,REAR[i])):
            x,y,clearance,pitch,yaw = offsets.get(f'{j}/{i}',control)
            turn = rot(pitch,0,yaw)
            floor = -np.min((q.v[soles[j]]-q.home[j+2]) @ turn[2])
            joints.append((j,np.array([x,y,floor+clearance]),turn,clearance))
        # The registered bind, boot sole and ankle differ for each outfit.
        # Sample its body partition only. Re-solve the limb at each contact.
        for _ in range(3):
            for j,aim,turn,clearance in joints:
                pole = q.p[j]+[.097 if j==12 else -.220,.92,.04]
                q.limb(j,aim,pole,turn)
            q.done = False
            q.settle()
            matrix = m.copy()
            matrix[12:] = q.matrices()[12:]
            q.stored = matrix
            body = q.skin()
            heights = []
            for j,aim,turn,clearance in joints:
                depth = float(body[soles[j],2].min())
                heights.append(depth)
                aim[2] += clearance-depth
            q.stored = None
        for name,n in [('kneeA',13),('kneeB',17),('bootA',14),('bootB',18)]:
            meta['points'][name] = matrix[n,:3,3].tolist()
        if not np.array_equal(m[:12],matrix[:12]) or row['prop'] != meta['prop']:
            raise ValueError('Upper track or attachment drift')
        stats.append(dict(frame=i,sole=heights,lowest=float(body[:,2].min())))
        output.append((matrix,meta))
    return collect(output,parent.source+' + 142 row 56 right lead'), stats


def make(root, source, dest, name, keys, offsets):
    q = LockedRig(root,name)
    parent = load_takes(source/name)
    source_rows = json.loads((source/name/'manifest.json').read_text())['entries']
    result = {}
    entries = {}
    for key in keys:
        take, stats = derive(q,parent[key],key,offsets)
        result[key] = take
        prev = source_rows[key]
        if revision(parent[key]) != prev['revision']:
            raise ValueError('Parent mismatch')
        entries[key] = dict(mode='registered right lead', parent=prev['revision'],
                            revision=revision(take), clock=prev['clock'],
                            original=[142,56], contacts=stats)
        print(name,key,[[round(1000*y,2) for y in r['sole']] for r in stats],flush=True)
    target = dest/name
    if target.exists():
        raise FileExistsError(target)
    write_takes(target,result)
    (target/'manifest.json').write_text(encode(dict(actor=name,offsets=offsets,entries=entries))+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    for k in ('root','source','dest'):
        parser.add_argument(k,type=Path)
    parser.add_argument('actors',nargs='+',choices=ACTORS)
    parser.add_argument('--keys',nargs='+',choices=KEYS,default=KEYS)
    parser.add_argument('--controls',type=Path)
    args = parser.parse_args()
    controls = json.loads(args.controls.read_text()) if args.controls else {}
    for name in args.actors:
        make(args.root,args.source,args.dest,name,args.keys,controls.get(name,{}))
