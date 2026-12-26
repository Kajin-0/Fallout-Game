"""Additional actions and explicitly routed sequences from an accepted bank."""
import argparse
from pathlib import Path
import time

from defence import dodge,evade
from gestures import routes,route,shade,score_watch
from grip_arcs import apply
from melee import PROFILES
from spear_sleeve import replay
from tracks import LockedRig,SCHEMA,create,load_takes,revision,save_master


def defaults(name):
    return dict(schema=SCHEMA,actor=name,controls=dict(PROFILES[name],
        visor={'Vault':.0,'Metal':.017,'Jacket':.016,'Leather':.018,'Combat':.042}[name]),
        overrides={},arc=None,ready=None)


def compose(q,db,input_dir):
    name=q.name
    profile=create(input_dir/'profiles'/(name+'.json'),defaults(name))
    raw=create(input_dir/'guard.json',dict(schema=SCHEMA,lookout=score_watch(),slips=evade()))
    motions=create(input_dir/'routes'/(name+'.json'),dict(schema=SCHEMA,steps=routes(name)))
    if profile['actor']!=name or any(d['schema']!=SCHEMA for d in (profile,raw,motions)):
        raise ValueError('Unexpected profile or score')
    basis=dict(db)
    ready=profile['ready']
    if ready:
        k='spear/Ready'
        if revision(db[k])!=ready['base']:raise ValueError('Ready pose changed')
        basis[k]=replay(q,db[k],k,ready['controls'])
    for k,body in profile['overrides'].items():
        for parameter,cues in body.items():
            for i,value in cues.items():
                raw['slips'][k][parameter][int(i)]=value
    ctl=profile['controls']
    new={k:dodge(q,basis,k,score,ctl) for k,score in raw['slips'].items()}
    for armed,k in [(False,'free/Survey'),(True,'spear/Idle')]:
        new[k]=shade(q,basis,raw['lookout'],ctl,armed)
    if profile['arc']:
        k='huntingRifle/Dodge'
        data=profile['arc']
        # Validate the source hand sockets before applying the arm cues.
        # A timing-only edit may freely propagate to all fitted actors.
        if any(r['prop']!=p for r,p in zip(new[k].meta,data['prop'],strict=True)):
            raise ValueError('Changed prop path requires review of the saved grip')
        new[k]=apply(q,new[k],k,data['controls'])
    sequences={k:route(db,c) for k,c in motions['steps'].items()}
    if set(db)&(set(new)|set(sequences)) or set(new)&set(sequences):
        raise ValueError('Cannot substitute an existing track')
    return profile,new,sequences,motions['steps']


def build(masters,base,edits,dest,name):
    t0=time.monotonic()
    q=LockedRig(masters,name)
    db=load_takes(base/name)
    profile,new,sequences,steps=compose(q,db,edits)
    folder=dest/name
    folder.mkdir(parents=True,exist_ok=True)
    save_master(q,folder,{},dict(**new,**sequences),profile,new,{},t0,steps)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('masters','base','edits','dest'):p.add_argument(k,type=Path)
    p.add_argument('name')
    build(**vars(p.parse_args()))
