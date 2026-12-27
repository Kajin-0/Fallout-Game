"""Resolve a review stage to editable input banks using their control digests.

Keep the resulting relative table. Regenerate only destination entries whose
receipts differ. Use the native density of the existing identity banks.
"""
import argparse
import json
from pathlib import Path
import re


def resolve(stage, banks):
    registry=json.loads((stage/'build.json').read_text())
    rows=[]
    for actor,keys in registry['actors'].items():
        candidates={}
        for name,path in banks.items():
            src=path/actor/'manifest.json'
            if not src.is_file():continue
            for k,record in json.loads(src.read_text())['entries'].items():
                candidates.setdefault((k,record['revision']),name)
        for key in keys:
            if not re.fullmatch('[a-zA-Z0-9]+/[a-zA-Z0-9]+',key):raise ValueError(key)
            stem='art/takes/'+actor+'/'+key.replace('/','-')+'-'
            (row,)=[r for src,r in registry['takes'].items() if src.startswith(stem)]
            code=row['revision']
            name=candidates.get((key,code))
            if not name:raise ValueError((actor,key,code,'Unresolved pose bank'))
            rows.append(dict(actor=actor,key=key,source=name,revision=code))
    if len(rows)!=len(registry['takes']):raise ValueError('Ambiguous plate mapping')
    return rows


def selected(rows, actor):
    groups={}
    for r in rows:
        if r['actor']!=actor:continue
        groups.setdefault(r['source'],[]).append(r['key'])
    return groups


def sources(values):
    bank={}
    for name,path in values:
        if name in bank or not re.fullmatch('[A-Za-z0-9_-]+',name):
            raise ValueError('Duplicate or invalid registration')
        bank[name]=Path(path).resolve()
    return bank


def verify(rows, banks):
    for actor in sorted(set(r['actor'] for r in rows)):
        for source,keys in selected(rows,actor).items():
            meta=json.loads((banks[source]/actor/'manifest.json').read_text())['entries']
            for r in rows:
                if r['actor']==actor and r['key'] in keys:
                    if meta[r['key']]['revision']!=r['revision']:raise ValueError('Pose revision changed')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('table',type=Path)
    p.add_argument('--capture',type=Path)
    p.add_argument('--bank',nargs=2,required=True,action='append',metavar=('TAG','PATH'))
    p.add_argument('--actors',nargs='+')
    p.add_argument('--render',nargs=2,type=Path,metavar=('MASTERS','OUT'))
    args=p.parse_args()
    banks=sources(args.bank)
    if args.capture:
        rows=resolve(args.capture,banks)
        with args.table.open('x') as f:f.write(json.dumps(rows,indent=1)+'\n')
    else:
        rows=json.loads(args.table.read_text())
    verify(rows,banks)
    print(len(rows),'registered controls verified',flush=True)
    if args.render:
        from render_takes import render
        masters,out=args.render
        if out.resolve().is_relative_to(Path.cwd().parent):raise ValueError('Private renders only')
        for actor in args.actors or sorted(set(r['actor'] for r in rows)):
            for name,keys in selected(rows,actor).items():
                render(masters,banks[name],out,actor,keys,1.,None)
