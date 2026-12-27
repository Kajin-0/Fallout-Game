"""Collect the approved blunt-weapon studies and independently solved strikes."""
from pathlib import Path
from time import monotonic
import argparse
import hashlib
import json
import numpy as np
from tracks import LockedRig, load_takes, revision, save_master
from melee_props import implement
from yard_motion import ACTORS,BLOCKS,PROFILES

ACTIONS=('Idle','Walk','Equip','Unequip','Dodge','Thrust','Slash')
STRIPS={f+'/'+k:(44 if f=='hammer' else 37)+i for f in PROFILES for i,k in enumerate(ACTIONS)}


def model_hashes():
    # Both studies use original rigid mesh geometry. The implemented face
    # order, material data and positions, independent of outfit, are hashed.
    return {f:hashlib.sha256(b''.join(np.ascontiguousarray(v).tobytes()
            for v in implement(f))).hexdigest() for f in PROFILES}


def collect(root,folder,dest,actor):
    start=monotonic()
    q=LockedRig(root,actor)
    parent=root/'collection-5'/actor
    old=load_takes(parent)
    manifest=json.loads((parent/'manifest.json').read_bytes())['entries']
    edits=load_takes(folder/actor)
    records=json.loads((folder/actor/'manifest.json').read_bytes())['entries']
    if set(edits)!=set(BLOCKS):raise ValueError('Expected four replacement performances')
    out=dest/actor
    if out.exists():raise FileExistsError(out)
    tracks={}
    profile={'geometry':model_hashes(),'locks':{},'reference':142}
    for k,block in STRIPS.items():
        base=manifest[k]
        if base['revision']!=revision(old[k]):raise ValueError(k+' base')
        t=tracks[k]=edits.get(k,old[k])
        if k in edits:
            r=records[k]
            if r['parent']!=base['revision'] or r['revision']!=revision(t) or r['original']!=[142,block]:
                raise ValueError(k+' override')
            if any(not np.array_equal(t[i][0],old[k][i][0]) for i in (0,-1)):raise ValueError('Guard')
        if [r['ms'] for r in t.meta]!=base['clock']['ms']:raise ValueError(k+' exposure')
        profile['locks'][k]=dict(parent=base['revision'],block=block)
    out.mkdir(parents=True)
    save_master(q,out,{},tracks,profile,tracks,{k:'equipment yard study' for k in tracks},start)
    check=json.loads((out/'manifest.json').read_bytes())
    assert check['actions']==14 and check['verified']>=check['keys']
    for k,t in tracks.items():
        result=check['entries'][k]
        if result['clock']['ms']!=manifest[k]['clock']['ms']:raise ValueError('Edited durations')
        if result['clock']['events']!=records.get(k,manifest[k])['clock']['events']:raise ValueError('Edited cues '+k)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('root','folder','dest'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=ACTORS)
    a=p.parse_args()
    for actor in a.actors:collect(a.root,a.folder,a.dest,actor)
