"""Solve the five registered sidearm keys on the heavy bind and plate fit."""
import argparse
from copy import deepcopy
from pathlib import Path
import numpy as np
from armed import FITTED
from tracks import LockedRig,load_takes,revision,write_takes,encode
from sidearm import SHOT,CLOCK,CLIP,make,inspect,PROFILES


def build(root,folder):
    name='T51b'
    q=LockedRig(root,name)
    db=load_takes(root/'heavy-v5'/name)
    aim=db['pistol/High']
    q.restore('pistol/High',3,*aim[3])
    cues=deepcopy(SHOT)
    # 143-59 has both palms raised together at the flash, then a high
    # barrel and a low off hand. Keep both the existing shoulder line
    # and the glove space specific to this suit.
    for c in cues:
        c['grip'][2]+=.083
        c['left'][2]+=.098
        c['chest'][2]*=.8
    # Keep the left gauntlet outside the thigh guard at maximum lift.
    cues[1]['left'][0]-=.083
    cues[1]['left'][1]+=.064
    profile=FITTED[name]
    saved=PROFILES.get(name)
    try:
        PROFILES[name]=profile
        take=make(q,db,cues)
        data=inspect(q,take)
    finally:
        if saved is None:del PROFILES[name]
        else:PROFILES[name]=saved
    assert np.array_equal(take.pose[0],aim[3][0])
    assert np.array_equal(take.pose[-1],aim[3][0])
    print('contact, wrist, intersections',[(v['grip_mm'],v['wrist_deg'],v['crossings']) for v in data],flush=True)
    assert all(not v['crossings'] for v in data)
    c=deepcopy(CLOCK)
    c.update(original=[143,59],source='Existing high pistol shot. Armored reference supplies key order only.')
    take.source='T51b registered aim, sidearm 143-59'
    info=dict(mode='armored fired sidearm',revision=revision(take),clock=c,original=[143,59],
              source=revision(aim),cues=cues,actor=name,profile=profile,samples=data)
    out=folder/name
    if out.exists():raise FileExistsError(out)
    write_takes(out,{CLIP:take})
    (out/'manifest.json').write_text(encode(dict(entries={CLIP:info}))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for n in ('root','dest'):p.add_argument(n,type=Path)
    a=p.parse_args()
    build(a.root,a.dest)
