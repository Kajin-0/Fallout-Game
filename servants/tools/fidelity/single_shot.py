"""Seat the approved five SMG single exposures at the existing high target.

Only the right arm and rigid socket change inside the action. Aim, target
elevation, and the first and last poses come from the fitted high bank.
Keep the single counter-swing, torso and foot tracks on the middle keys.
"""
import argparse
from copy import deepcopy
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from arms import hold, back, bore, length
from gestures import collect, finish, expose
from melee import PROFILES, distribute_twist
from rig import rot
from tracks import LockedRig, encode, load_takes, revision, write_takes

KEY='smg10/SnapHigh'
TOOL='smg10'


def frame(source):
    return np.array(source[:3]),Rotation.from_matrix(np.array(source[3:]).reshape(3,3)).as_matrix()


def solve(q,take,low,high,fit=None):
    samples=[]
    for i,j in enumerate((0,1,1,6,0)):
        m,row=take[i]
        if i in (0,4):
            pose,info=deepcopy(high[0])
            info.update(ms=row['ms'],event=row['event'])
            samples.append((pose,info))
            continue
        q.restore('smg10/Snap',i,m,row)
        q.stored=None
        q.elbow_marks={}
        q.previous_elbow=None
        q.toss=0
        q.stock=None
        q.prop=None
        q.notes={}
        q.tag=KEY+str(i)
        # Apply only the existing change in elevation at this shoulder.
        p0,r0=frame(low.meta[j]['prop'])
        p1,r1=frame(high.meta[j]['prop'])
        g,r=frame(row['prop'])
        axes=r1 @ r0.T @ r
        side=q.p[5]+np.array([.63+(fit or PROFILES[q.name])['elbow']*.3,-.50,-.57])
        grip=hold(q,5,g+(p1-p0),axes @ rot(-17),'trigger',side)
        q.prop=(TOOL,grip,axes)
        q.notes.update(grip=grip,butt=grip-back[TOOL]*axes[:,1]+bore[TOOL]*axes[:,2],
                       muzzle=grip+length[TOOL]*axes[:,1]+bore[TOOL]*axes[:,2])
        finish(q,[5])
        placed,meta=expose(q,row['ms'],row['event'])
        placed[:5]=m[:5]
        placed[8:]=m[8:]
        samples.append((placed,meta))
    result=collect(samples,'SMG block 74 on the existing elevated target')
    distribute_twist(q,result,joints=(5,6,7))
    if not np.array_equal(result.pose[[0,-1]],high.pose[[0,0]]):
        raise ValueError('Different entry or recovery')
    if not np.array_equal(result.pose[:,3],take.pose[:,3]):
        raise ValueError('Head motion changed')
    return result


def build(root,output,actor):
    q=LockedRig(root,actor)
    src=load_takes(root/'collection-5'/actor)
    keys=['smg10/Snap','smg10/Fire','smg10/FireHigh']
    t=solve(q,*(src[k] for k in keys))
    folder=output/actor
    if folder.exists():raise FileExistsError(folder)
    write_takes(folder,{KEY:t})
    clock=dict(ms=[r['ms'] for r in t.meta],events={str(i):r['event'] for i,r in enumerate(t.meta)
              if r.get('event')},original=[142,74],reference_ms=None,
              cadence='Original engine pulse and 250 ms recovery, relative single-shot exposures')
    info=dict(mode='single on existing high target',revision=revision(t),clock=clock,
              sources={k:revision(src[k]) for k in keys})
    (folder/'manifest.json').write_text(encode(dict(actor=actor,entries={KEY:info}))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','output'):p.add_argument(k,type=Path)
    p.add_argument('actor',choices=('Vault','Combat','Leather','Metal','Jacket'))
    build(**vars(p.parse_args()))
