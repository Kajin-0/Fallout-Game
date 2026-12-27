"""Combat visor wipe. Transfer the classic cross-body sweep on the left chain.

The current Combat root, both feet, chest, rigid helmet, weapon arm, and
pistol transform stay on the accepted idle track. Resolve the glove, elbow
and pauldron using the target's registered lengths. No facial markers.
"""
from copy import deepcopy
from pathlib import Path
import argparse
import json

import numpy as np

from gestures import collect
from project_rig import LockedRig
from rig import rot,align
from tracks import encode,load_takes,revision,write_takes
from wipe9 import roll_arm

SOURCE='pistol/Idle'
KEY='pistol/Brow'
# Forearm clearance forward, lateral compensation, wrist height in mm.
# The guide uses the original Vault idle sweep from the approved bank.
DEFAULT=[
    None, (17,-9,0), (51,-18,4), (46,-14,6), (40,-9,8), (36,-6,6),
    (33,-4,4), (13,-12,-5), (14,-17,-8), (9,-15,-4), None
]


def solve(q,accepted,vault,settings):
    result=[]
    if len(accepted)!=len(vault) or len(accepted)!=len(settings):
        raise ValueError('Idle duration differs')
    for i,((old,record),(guide,ref),mark) in enumerate(zip(accepted,vault,settings)):
        row=deepcopy(record)
        event={0:'seat',2:'lift',5:'wipe',8:'release',10:'rest'}.get(i)
        if not mark:
            result.append((old.copy(),dict(row,ms=105,event=event)))
            continue
        q.restore(SOURCE,i,guide,ref)
        fore=q.p[11]-q.p[10]
        palm=q.frames[9].copy()
        elbow,wrist=q.p[10].copy(),q.p[11].copy()
        q.restore(SOURCE,i,old,record)
        q.stored=None
        dy,dx,dz=np.array(mark)*.001
        # Lift about the clavicle. The shoulder block follows its rigid
        # anchor, independent of the subsequent glove rotations.
        lift=[0,2,5,6,6,7,6,4,1,0,0][i]
        lead=[0,5,7,6,6,5,4,10,6,2,0][i]
        q.d[8]=rot(0,lift,-lead) @ q.d[8]
        q.chain(8,9)
        q.limb(9,wrist+[dx,dy,dz],elbow+[dx,dy*.56,dz],np.eye(3))
        moved=q.p[11]-q.p[10]
        q.mount(9,align(fore,moved) @ palm,ref['hands'][1])
        roll_arm(q,i)
        m=q.matrices()
        m[:8]=old[:8]
        m[12:]=old[12:]
        hand=q.landmarks()
        row.update(ms=105,event=event,hands=[record['hands'][0],ref['hands'][1]])
        for tag in ['thumb9','palm9','handB','elbow9']:
            if tag in hand:row['points'][tag]=hand[tag].tolist()
        for tag,j in [('elbow9',10),('handB',11)]:
            row['points'][tag]=q.p[j].tolist()
        for j in (8,9,10):
            if abs(np.linalg.norm(q.p[j+1]-q.p[j])-q.L[j])>1e-6:
                raise ValueError('Left chain length')
        if row.get('prop')!=record.get('prop') or not np.array_equal(m[:8],old[:8]):
            raise ValueError('Protected keys moved')
        result.append((m.copy(),row))
    return collect(result,'Classic 142/59. Combat visor wipe, current helmet and standard pistol.')


def build(root,source,out,settings):
    name='Combat'
    base=load_takes(source/name)[SOURCE]
    vault=load_takes(source/'Vault')[SOURCE]
    q=LockedRig(root,name)
    take=solve(q,base,vault,settings)
    dest=out/name
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,{KEY:take})
    entry=dict(mode='Left arm wipe',revision=revision(take),source=revision(base),
               reference=revision(vault),original=[142,59],controls=settings,
               clock=dict(ms=[105]*11,events={str(i):row['event'] for i,(_,row) in enumerate(take) if row.get('event')}))
    (dest/'manifest.json').write_text(encode(dict(actor=name,entries={KEY:entry}))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for field in ('root','source','out'):p.add_argument(field,type=Path)
    p.add_argument('--control',type=Path)
    a=p.parse_args()
    build(a.root,a.source,a.out,json.loads(a.control.read_text()) if a.control else DEFAULT)
