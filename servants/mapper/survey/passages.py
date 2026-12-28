"""Reconcile reciprocal physical passages, never script exits or world permissions.

The extracted components are for isolated developer visits. The campaign
adapter takes entrances and permissions from its own quest records.
"""
from collections import defaultdict
import json


def dist(a,b):
    return max(abs(a[0]-b[0]),abs(a[1]-b[1]))


def link_sites(output, sites, landings, cell):
    roots = {s['id']:json.loads((output/'sites'/(s['id']+'.json')).read_text()) for s in sites}
    maps = {m['id']:m for r in roots.values() for m in r['maps']}
    owners = {m['id']:r['id'] for r in roots.values() for m in r['maps']}
    registry = {(code,m['elevation']):m['id'] for s in sites for code in s['codes']
                for m in roots[s['id']]['maps']}
    gaps=[]
    neighbors=defaultdict(set)
    lifts=defaultdict(list)
    candidates=defaultdict(list)
    used=defaultdict(set)
    pairs=[]

    def connect(a,b,inspection=False):
        here,there = a['map'],b['map']
        if here==there:return
        for p in [a,b]:
            p['selected']=next((tuple(c) for c in p['near'] if tuple(c) not in used[p['map']]),None)
            if not p['selected']:
                gaps.append([p['map'],p['at'],'no free approach'])
                return
        for p,q in [(a,b),(b,a)]:
            src,dest=maps[p['map']],maps[q['map']]
            label={'edge':'','lift':'Lift · ','up':'Ladder · ','down':'Ladder · ','stairs':'Stairs · '}[p['kind']]
            if inspection and p is b:
                label='Survey return · '
            src['exits'].append(dict(id='pass-'+str(p['at'])+'-'+str(len(pairs)),
                cell=p['selected'],label=(label+dest['title'])[:64],to=dest['id'],
                target='pass-'+str(q['at'])+'-'+str(len(pairs)),minutes=1))
            used[p['map']].add(p['selected'])
            neighbors[owners[src['id']]].add(owners[dest['id']])
        pairs.append([here,there,a['at'],b['at'],a['kind']+('-inspection' if inspection else '')])

    for here,m in maps.items():
        carpets=defaultdict(list)
        for p in m['survey']['ports']:
            kind=p['kind']
            data=p['data']
            n=p['at']
            if kind=='edge' and data[0]<0:continue
            if not p.get('near'):
                gaps.append([here,n,'unreachable portal'])
                continue
            q=dict(p,map=here)
            if kind=='lift':
                if data[0]>=0 and data[1]>=0:lifts[data[0]].append(q)
                continue
            if kind=='edge':
                where,hexid,z,_=data
            else:
                if len(data)!=2:
                    gaps.append([here,n,'unknown destination'])
                    continue
                code,where=data if kind=='stairs' else data[::-1]
                hexid,z=code&65535,(code>>29)&3
            if where<=0 and kind!='edge':
                there=owners[here]+'-'+str(z)
            else:
                there=registry.get((where,z))
            if there not in maps or there==here or not 0<=hexid<40000:
                gaps.append([here,n,'unresolved target',where,z,hexid])
                continue
            q['dest']=hexid
            if kind=='edge':carpets[there].append(q)
            else:candidates[here,there].append(q)
        for there,edges in carpets.items():
            # A carpet is a strip of neighboring exit hexes. Use a single
            # in-game crossing for each strip, on an actual floor cell.
            while edges:
                group=[edges.pop()]
                for p in group:
                    for q in edges[:]:
                        if dist(p['cell'],q['cell'])<=3:
                            group.append(q)
                            edges.remove(q)
                mid=min(group,key=lambda e:sum(dist(e['cell'],j['cell']) for j in group))
                candidates[here,there].append(mid)

    def hex_dist(a,b):
        return dist(divmod(a,200),divmod(b,200))
    for (here,there),half in sorted(candidates.items()):
        back=candidates.get((there,here),[])
        while half and back:
            a,b=min(((a,b) for a in half for b in back),key=lambda pair:
                    hex_dist(pair[0]['dest'],pair[1]['at'])+hex_dist(pair[1]['dest'],pair[0]['at']))
            connect(a,b)
            half.remove(a)
            back.remove(b)
    for bank in lifts.values():
        for a in bank:
            for b in bank:
                if b['data'][1]==a['data'][1]+1:connect(a,b)
    # Some sites have a route *out* but no incoming grid (e.g. a
    # scripted arrival). Keep the real source and destination, and label
    # the reverse control as an inspection aid. Never guess an offset,
    # infer a mission unlock, or replace one of the reciprocal links.
    existing={frozenset((a,b)) for a,b,*_ in pairs}
    for (here,there),half in candidates.items():
        for a in half:
            n=a['dest']
            i,j=cell(n)
            if (frozenset((here,there)) in existing or not n or
                    not (0<=i<256 and 0<=j<336) or not landings[there][i+256*j]
                    or (i,j) in used[there]):
                gaps.append([here,a['at'],'unpaired',there])
                continue
            b=dict(at=n,map=there,kind='edge',near=[(i,j)])
            connect(a,b,inspection=True)
    for r in roots.values():
        for m in r['maps']:
            for p in m['survey']['ports']:p.pop('near',None)
        path=output/'sites'/(r['id']+'.json')
        path.write_text(json.dumps(r,separators=(',',':'),ensure_ascii=False))
    for s in sites:
        group={s['id']}
        todo=[s['id']]
        for k in todo:
            for other in neighbors[k]-group:
                group.add(other)
                todo.append(other)
        s['linked']=sorted(group-{s['id']})
    return dict(pairs=pairs,gaps=gaps)
