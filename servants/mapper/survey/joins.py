"""Add physical search keys and measured wall joins to a private library.

A wall in a numbered panel may span a sequence of different frames.
Derive directed walks only from repeated adjacent pieces in the original
geometry. Never reverse pixels or infer a replacement door from its width.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path


def decorate(pieces, fields, frames):
    parts = {p['id']: p for p in pieces}
    walls = {k: p for k, p in parts.items() if p['layer']=='walls' and 'opening' not in p}
    votes = defaultdict(Counter)
    for m in fields:
        run = {(o['x'],o['y']): o['proto'] for o in m['objects']
               if o['proto'] in walls and not o.get('door') and o.get('solid')}
        for (x,y), key in run.items():
            axis = parts[key]['axis']
            steps = ((42,32),) if axis == 'v' else ((42,-32),(84,0))
            for dx,dy in steps:
                neighbor = run.get((x+dx,y+dy))
                if neighbor and walls[neighbor]['axis']==axis:
                    votes[key,+1][neighbor,dx,dy] += 1
                    votes[neighbor,-1][key,-dx,-dy] += 1
    links = {}
    for (key,sign), counts in votes.items():
        (other,dx,dy),n = counts.most_common(1)[0]
        if n >= 3 and n >= .57*sum(counts.values()):
            links[key,sign] = other,dx,dy
    total = Counter()
    for p in pieces:
        k = p['id']
        f = frames[k]
        terms = ['frame-'+str(f['fid']&4095), 'turn-'+str(f['rotation']), 'key-'+str(f['frame'])]
        if f['pid'] is not None:
            n = f['pid']&0xffffff
            terms.extend(['pid-'+str(n), 'pid-'+str(f['pid']), f"pid-{n:03}"])
        p['tags'] = list(dict.fromkeys(p['tags']+terms))
        p.pop('course',None)
        if k not in walls:
            continue
        chain = {}
        for name,sign in [('before',-1),('after',1)]:
            if (k,sign) in links:
                other,dx,dy = links[k,sign]
                if links.get((other,-sign)) == (k,-dx,-dy):
                    chain[name] = [other,dx,dy]
                    total[name]+=1
        if chain:
            p['course']=chain
            total['segments']+=1
    return total


def build(kit, records):
    folder = kit/'survey'
    path = folder/'pieces.json'
    pieces = json.loads(path.read_bytes())
    sites = json.loads((folder/'index.json').read_bytes())['sites']
    fields = (m for s in sites for m in
              json.loads((folder/'sites'/(s['id']+'.json')).read_bytes())['maps'])
    print(dict(decorate(pieces,fields,json.loads((records/'frames.json').read_bytes()))))
    new = path.with_suffix('.pending')
    new.write_text(json.dumps(pieces,separators=(',',':')))
    new.replace(path)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kit',type=Path)
    parser.add_argument('records',type=Path)
    args = parser.parse_args()
    build(args.kit,args.records)
