"""Versioned accessory moves with body-only per-outfit corrections."""
from pathlib import Path
import argparse
from time import monotonic

from inspection import inspect,score as inspection
from stowing import stow,score as stowing
from melee import PROFILES
from tracks import create,LockedRig,SCHEMA,load_takes,save_master


def library():
    return dict(stowing(),**{'smg10/Inspect':inspection()})


def profile(name):
    return dict(schema=SCHEMA,actor=name,controls=PROFILES[name],overrides={})


def build(masters,base,edits,dest,name):
    start=monotonic()
    p=create(edits/'profiles'/(name+'.json'),profile(name))
    data=create(edits/'scores.json',dict(schema=SCHEMA,actions=library()))
    if p['actor']!=name or p['schema']!=SCHEMA or data['schema']!=SCHEMA:
        raise ValueError('Score mismatch')
    q=LockedRig(masters,name)
    db=load_takes(base/name)
    scores=data['actions']
    for k,row in p['overrides'].items():
        for field,changes in row.items():
            for i,cue in changes.items():
                scores[k][field][int(i)]=cue
    out={}
    for k,row in scores.items():
        if k in db:raise ValueError('Would overwrite an approved action')
        if k=='smg10/Inspect':
            out[k]=inspect(q,db,row,p['controls'])
        elif k.endswith('/Unequip'):
            out[k]=stow(q,db,k,row,p['controls'])
        else:
            raise ValueError(k)
    folder=dest/name
    folder.mkdir(parents=True,exist_ok=True)
    save_master(q,folder,{},out,p,out,{},start)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('masters','base','edits','dest'):p.add_argument(k,type=Path)
    p.add_argument('name')
    build(**vars(p.parse_args()))
