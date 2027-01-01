"""Measure cardinal singletons and the range of cluster distances by native level."""
import argparse
import csv
from pathlib import Path
import json
import sqlite3
from collections import Counter,defaultdict
import numpy as np
from scipy.spatial import cKDTree
from source import n, Corpus, check
from survey import fraction, number

SIDES=[(1,0),(0,1),(-1,0),(0,-1)]


def substrate(art):
    if art.startswith('edg5'):
        return 'packed'
    if art.startswith('edg4') or art in ('edg3000','edg2003'):
        return 'broken'
    if art.startswith('edg'):
        return 'transition'
    return n.family(art)


def defects(s):
    result=Counter()
    for (u,v),code in s.items():
        peers=[s.get((u+x,v+y)) for x,y in SIDES]
        if any(not k for k in peers) or code=='transition':
            continue
        result['centers']+=1
        if code not in peers:
            result['singleton']+=1
        if code in ('packed','broken'):
            result['earth']+=1
            if all(k=='broken' if code=='packed' else k=='packed' for k in peers):
                result['island']+=1
    return {k:result[k] for k in ('centers','singleton','earth','island')}


def probe(corpus, k, level, ref):
    masks=corpus.masks(ref,level)
    tiles=np.unique(n.TILE[masks['core']])
    art={i:corpus.bank.tiles[level['tiles'][i]&4095] for i in tiles if i<10000}
    s={tuple(n.UV[i]):substrate(a) for i,a in art.items()}
    keys=[]
    for o in level['objects']:
        h=o['hex']
        if o['flags']&1 or o['pid']>>24!=2 or not 0<=h<40000 or not masks['core'][h]:
            continue
        title=corpus.archive.description(o['pid'])[0]
        role=n.role(o['frameName'],title,o['sub'])
        if role in n.NATURE:
            keys.append(h)
    xy=n.XY[sorted(set(keys))]
    tree=cKDTree(xy) if len(xy)>1 else None
    metrics=defects(s)
    return dict(ref=ref,split=corpus.split(ref),base=corpus.families[ref]['family'],
                core=int(masks['core'].sum()),tiles=len(art),
                distinct=len(xy),pins=len(keys),**metrics,isolated=fraction(metrics['singleton'],metrics['centers']),
                **{'near'+str(d):number(len(tree.query_pairs(d+.01))*2/len(xy)) if tree else None for d in (1,3,6)})


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('db',type=Path)
    for flag in ('dat','ce','env','sites'):
        cli.add_argument('--'+flag,type=Path,required=True)
    args=cli.parse_args()
    a=Corpus(args.dat,args.ce,args.env,args.sites)
    rows=[]
    with sqlite3.connect(args.db.resolve().as_uri()+'?mode=ro',uri=True) as db:
        db.row_factory=sqlite3.Row
        old={r['ref']:dict(r) for r in db.execute('SELECT * FROM samples')}
        for k in a.paths:
            for i,level in a.page(k)['floors'].items():
                ref=f'{k}.{i}'
                row=probe(a,k,level,ref)
                b=old[ref]
                check(fraction(row['pins']*100,row['core'])==b['naturalDensity'],ref+' density changed')
                rows.append({**row,**{s:b[s] for s in ['naturalDensity','natureGap','clear4','open3','sameSoil']}})
    print(json.dumps(rows,indent=1))


if __name__=='__main__':
    main()
