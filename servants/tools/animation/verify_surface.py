"""Regress published and provisional controls on the actual registered body."""
import argparse
from pathlib import Path
from time import monotonic
import numpy as np

from props import equipment
from melee_props import equipment as study
from components import bind
from tracks import LockedRig,load_takes,encode,revision
from surface import Surface,test
from control_audit import contacts


def verify(masters,stage,actor,out):
    start=monotonic()
    p=masters/stage/actor
    q=LockedRig(masters,actor)
    db=load_takes(p)
    manifest=__import__('json').loads((p/'manifest.json').read_text())
    s=Surface(q)
    trials={}
    total=bad=0
    for k,entry in manifest['entries'].items():
        if entry['mode'] not in ('registered page','new review','review revision'):continue
        take=db[k]
        assert revision(take)==entry['revision']
        rows=[]
        for i,(pose,row) in enumerate(take):
            q.restore(k,i,pose,row)
            q.accessory=study if k.split('/')[0] in ('knife','hammer','stick') else None
            bind(q,row)
            prop=equipment(q) if q.prop is not None else None
            shot=s.snapshot(prop[0][prop[1]] if prop is not None and len(prop[1]) else None)
            shot['grip']=contacts(q,row)
            shot['floor']=q.metrics[-1]['floor']
            shot['head_local']=q.metrics[-1]['local']
            if prop is not None and len(prop[0]):shot['prop_low']=float(prop[0][:,2].min())
            hits={key:t['triangles'] for key,t in shot['crossings'].items() if t['triangles']}
            total+=1
            if hits:
                bad+=1
                print(actor,k,i,hits,flush=True)
            rows.append(shot)
        trials[k]=rows
    audit=q.audit()
    audit.pop('samples')
    record=dict(total=total,bad=bad,face=audit,clips=trials,elapsed=round(monotonic()-start,3))
    out.mkdir(exist_ok=True,parents=True)
    (out/(actor+'.json')).write_text(encode(record)+'\n')
    print(actor,total,bad,'with any selected surface crossing',record['elapsed'],flush=True)


if __name__=='__main__':
    test()
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('stage')
    p.add_argument('out',type=Path)
    p.add_argument('actors',nargs='+')
    a=p.parse_args()
    for actor in a.actors:verify(a.masters,a.stage,actor,a.out)
