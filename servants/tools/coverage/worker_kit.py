"""Tools carried by the civilian on two separate source sheets.

This is a study of 139 (blade) and 140 (short stick), independent of
the worker's actual inventory. Never use the green clothing as a replacement
skin for the registered actor. Exposures are project timings.
"""
import argparse
import json
from pathlib import Path
from copy import deepcopy

import numpy as np
from counterarm import apply,plan,twist
from melee import generate
from tracks import LockedRig,write_takes,load_takes,revision,encode,file_hash
from yard_motion import keys
from worker import REST

PROFILE={'elbow':.45,'roll':0.,'reach':0.,'space':.01,'chest':.92}
LABELS=['Idle','Walk','Equip','Unequip','Dodge','Thrust','Slash','Throw']
BOOKS={'knife':('edits-actions-v9/melee.json',139,[12,8,5,5,9,11,12,12]),
       'stick':('edits-baton-v2/baton.json',140,[12,8,9,9,8,10,12])}


def registration(key,r):
    if key=='knife/Thrust':
        # #27 E 5: blade still forward but elbow already flexing.
        r['implement'].insert(5,[.178,.539,.991,6,-3,32])
        r['body'].insert(5,[.113,-.197,.269,21,29,5,1,19])
        r['other'].insert(5,[-.318,-.655,1.04])
        r['ankles'].insert(5,deepcopy(r['ankles'][4]))
        r['ms'].insert(5,72)
        r['arrive']=[10]
        r['events']={2:'load',4:'impact',10:'ready'}
    if key=='stick/Unequip':
        # #25 E 5: free hand lowered, lead arm still behind the shoulder.
        r['implement'].insert(5,[.418,-.042,1.532,0,0,0])
        r['body'].insert(5,[-.009,.002,.02,4,-5,-1,-3,-2])
        r['other'].insert(5,[-.362,.022,.913])
        r['ankles'].insert(5,deepcopy(r['ankles'][4]))
        r['ms'].insert(5,90)
        r['brace'].insert(5,0.)
        r['arrive']=[8]
        r['empty']=[5,6,7,8]
        r['events']={3:'stow',5:'release',8:'rest'}
    return r


def build(root,dest,overrides):
    q=LockedRig(root,'Peasant')
    source=load_takes(root/'actions-v5/Peasant')
    assert revision(source['free/Idle'])==REST
    takes={};entries={}
    for group,(file,sheet,lengths) in BOOKS.items():
        book=root/file
        cues=json.loads(book.read_bytes())['actions']
        for index,n in enumerate(lengths):
            key=group+'/'+LABELS[index]
            row=registration(key,keys(key,deepcopy(cues[key])))
            for kind,patch in overrides.get(key,{}).items():
                if kind not in ('implement','ankles','body','other'):raise ValueError(kind)
                for i,target in patch.items():row[kind][int(i)]=target
            t=generate(q,source,key,row,PROFILE)
            if row.get('ease'):t=apply(t,plan(q,t),twist(q,t))
            assert len(t)==n
            drift=[]
            for i,x in enumerate(t.meta):
                if x['prop'] and str(i) not in row.get('flight',{}):assert 'grip' in x['points'],(key,i)
                if 'mount' in x['points']:
                    sep=np.linalg.norm(np.subtract(x['points']['mount'],x['points']['grip']))
                    drift.append(abs(float(sep)-row['brace'][i]))
            assert max(drift,default=0)<1e-6
            t.source='Worker study '+str(sheet)+'-'+str(index+22)
            takes[key]=t
            entries[key]=dict(mode='study',revision=revision(t),original=[sheet,index+22],
                clock=dict(ms=row['ms'],events=row['events'],reference_ms=None),
                control=file_hash(book),pose=row,profile=PROFILE,brace_gap_m=max(drift,default=None))
            print(key,len(t),flush=True)
    out=dest/q.name
    if out.exists():raise FileExistsError(out)
    write_takes(out,takes)
    (out/'manifest.json').write_text(encode(dict(entries=entries,actor=q.name))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','dest'):p.add_argument(k,type=Path)
    p.add_argument('--controls',type=Path)
    a=p.parse_args()
    build(a.root,a.dest,json.loads(a.controls.read_bytes()) if a.controls else {})
