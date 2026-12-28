"""Build private, machine-readable inventories. This does not grant
campaign access, simulate crossings or infer a building from a file name.
Keep the output with the local kit, never in a source checkout.
"""
import argparse
import csv
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

from archive import KINDS


def read(file):
    return json.loads(file.read_bytes())


def row(name, value):
    return '|'.join(str(r[name]) for r in value if r.get(name))


def put(directory, name, rows):
    if not rows:
        return
    with (directory / (name + '.csv')).open('w', newline='', encoding='utf-8-sig') as dest:
        writer = csv.DictWriter(dest, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('kit', 'records', 'verified', 'panels', 'output'):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    dest = args.output
    dest.mkdir(parents=True, exist_ok=True)
    survey = args.kit / 'survey'
    index = read(survey / 'index.json')
    palette = {p['id']:p for p in read(survey / 'pieces.json')}
    catalog = read(args.kit / 'catalog.json')
    by_id = {p['id']:p for p in catalog['pieces']}
    records = args.records
    shapes = read(records / 'frames.json')
    verified = read(args.verified)
    new = read(args.panels)['entries']
    runs = read(records / 'passages.json')
    pins = read(records / 'anchors.json')
    ledger = read(records / 'ledger.json')
    overlay = read(survey / 'bound.json')
    stock = args.kit / ('charter-' + overlay['stock'] + '.json')
    assert hashlib.sha256(stock.read_bytes()).hexdigest() == overlay['stock']
    campaign = read(stock)
    edits = {m['id']:m for m in overlay['pages']}
    wings = {m['id'] for m in overlay['added']}
    exits = defaultdict(list)
    for r in overlay.get('paths', []):
        exits[r['parent']].append(r['path'])
    fields = {}
    for m in campaign['maps']:
        k = m['id']
        fields[k] = edits[k] if k in edits else dict(m, exits=m['exits']+exits.get(k, []))
    fields.update({m['id']:m for m in overlay['added']})
    assert set(fields) == {v['id'] for v in index['areas']}
    archive_use, active_use = Counter(), Counter()
    matches = defaultdict(list)

    def count(m, totals):
        parts = Counter(m['terrain'].values())
        parts.update(o['proto'] for o in m['objects'])
        totals.update(parts)

    rows = []
    for k,m in fields.items():
        overlay_id = ''
        if 'survey' in m:
            count(m, active_use)
            v = m['survey']
            overlay_id = f"survey-{v['source']}-{v['level']}"
            matches[overlay_id].append(k)
        mode = ('resited' if k in edits else 'addition' if k in wings else
                'new trail exit' if exits.get(k) else 'retained')
        obj = m['objects']
        rows.append(dict(field=k, title=m['title'], site=m.get('site',''), district=m.get('district',''),
                         change=mode, source=overlay_id, elevation=m.get('elevation',0),
                         start=','.join(map(str,m['spawn'])), exits=row('to', m['exits']),
                         actors=row('id', m['actors']), roles=row('role', m['actors']),
                         counters=row('counter', obj), exams=row('detail', obj),
                         mechanisms=row('id',[o for o in obj if o.get('action')]),
                         doors=sum('door' in o for o in obj), lamps=sum('lamp' in o for o in obj),
                         containers=sum(bool(o.get('container')) for o in obj),
                         clues=row('id',[o for o in obj if o.get('examine')]),
                         changes=row('effectFlag', obj), triggers=row('id',m.get('triggers',[]))))
    assert len(edits)+len(wings)+len(exits)+sum(r['change']=='retained' for r in rows)==len(rows)
    put(dest, 'campaign', rows)
    put(dest, 'sites', [dict(id=k,title=v['title'],map=v.get('map'),hidden=v.get('hidden',False),
                            proximity=bool(v.get('find')),fields='|'.join(r['field'] for r in rows if r['site']==k))
                        for k,v in campaign['routes']['sites'].items()])
    put(dest, 'encounters', [dict(id=v['id'],label=v['title'],field=v['map'],land=v['land'],
                            kinds='|'.join(v['kinds']),hostile=v['danger'],seed=v.get('seed'))
                         for v in campaign['encounters']])
    level_rows = []
    for site in index['sites']:
        for m in read(survey / 'sites' / (site['id']+'.json'))['maps']:
            count(m,archive_use)
            k = m['id']
            rec = pins[k]
            level_rows.append(dict(name=site['id'],listed='|'.join(map(str,site['codes'])),level=k,
                title=m['title'],sourceSHA256=rec['source'],overlay='|'.join(matches[k]),
                entry=','.join(map(str,m['spawn'])),floors=len(m['terrain']),
                roofs=rec['roofGroups'],objects=len(m['objects']),sourceNPCs=len(rec['actors']),
                doors=sum('door' in o for o in m['objects']),containers=sum(bool(o.get('container')) for o in m['objects']),
                emitters=sum('lamp' in o for o in m['objects']),blockers=rec['blocked'],
                routes=row('to',m['exits']),controls=json.dumps(rec['census'],sort_keys=True)))
    assert len(level_rows)==ledger['elevations']
    assert set(matches).issubset(pins)
    put(dest, 'elevations', level_rows)
    put(dest, 'links', [dict(left=a,right=b,source=x,destination=y,kind=t) for a,b,x,y,t in runs['pairs']])
    put(dest, 'unsupported-ports', [dict(level=k,hex=n,issue=tag,detail=str(data))
                                    for k,n,tag,*data in runs['gaps']])
    identities = defaultdict(set)
    summary = defaultdict(Counter)
    new_by_id = {v['art']['id']:v for v in new.values()}
    art = []
    for k, p in palette.items():
        f = shapes[k]
        category = KINDS[f['fid'] >> 24]
        layer = p['layer']
        style = 'original'
        a = url = crop = guide = origin = digest = ''
        if 'registration' in p:
            style = 'kit'
            a = p['registration'][0]
            old = by_id[a]
            cert = verified[a]
            assert not old.get('legacyIssue') and cert.get('confirmed'), a
            hit = next(q for q in cert['confirmed'] if q['fid']==f['fid'] and
                       (f['pid'] is None or q['pid']==f['pid']))
            url,crop,guide,origin,digest = (cert['sheet'],old.get('rect',''),cert['guide'],
                                          hit['printed'],old['rgbaSHA256'])
        elif 'extra' in p:
            style = 'new'
            a = p['extra']['id']
            reg = new_by_id[a]
            assert k in reg['ids']
            url,crop,guide,origin,digest = (reg['source'],reg['rect'],reg['proof']['box'],
                                          reg['tag'][3],p['extra']['rgbaSHA256'])
        for key in (category+'/'+layer, 'all'):
            summary[key][style+'Frames'] += 1
            summary[key][style+'InArchive'] += archive_use[k]
            summary[key][style+'InCampaign'] += active_use[k]
            identities[key,style].add(a or f['art'])
        art.append(dict(key=k,category=category,layer=layer,pid=f['pid'],fid=f['fid'],frm=f['source'],
                turn=f['rotation'],sample=f['frame'],source=f['art'],art=style,piece=a,
                page=url,printed=origin,rect=crop,guide=guide,rgba=digest,
                frames=p.get('loop',{}).get('count',1),hz=p.get('loop',{}).get('rate',0),
                archive=archive_use[k],campaign=active_use[k]))
    put(dest,'material',art)
    for (key,style),ids in identities.items():
        summary[key][style+'Distinct'] = len(ids)
    info=dict(archive=ledger,sites=len(index['sites']),listed=sum(bool(s['codes']) for s in index['sites']),
              untouched=len(campaign['maps'])-len(edits)-len(exits),changed=len(edits),trailheads=len(overlay.get('paths',[])),
              new=len(wings),fields=len(fields),matches=len(matches),prototypes=len(palette),
              registry=len(by_id),screenedRegistrations=len(verified),holds=Counter(r['hold'] for r in verified.values() if r.get('hold')),
              loops=sum('loop' in p for p in palette.values()),
              movingFixtures=sum(active_use[k] for k,p in palette.items() if 'loop' in p),
              surfaces=summary,links=len(runs['pairs']),
              inspectionReturns=sum(k.endswith('-inspection') for *_,k in runs['pairs']),
              gaps=Counter(g[2] for g in runs['gaps']))
    (dest/'inventory.json').write_text(json.dumps(info,indent=2,sort_keys=True)+'\n')
    print(dict(summary['all']))


if __name__=='__main__':
    main()
