"""Reconcile the supplied grid index and the installed Mapper selection.

An archive row is evidence for a block. It does not establish a live role,
a rig, a direction that was never observed, or approval of a performance.
"""
import csv
import hashlib
import json
import sys
import zipfile
from pathlib import Path

ORDER = 'NE E SE SW W NW'.split()


def rows(path):
    with path.open(encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


def raw(path, token):
    return json.JSONDecoder().raw_decode(path.read_text().split(token, 1)[1])[0]


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def write(path, entries):
    with path.open('w', newline='') as f:
        out = csv.DictWriter(f, fieldnames=list(entries[0]))
        out.writeheader()
        out.writerows(entries)


def audit(home, archive, kit, out):
    out.mkdir(exist_ok=True, parents=True)
    a1 = home / 'A01'
    old = home / 'A07'
    grids = json.loads((a1/'reference/old/grids.json').read_bytes())
    index = {int(r['id']):r for r in rows(a1/'engineering/SOURCE_MAP.csv')}
    prior = {(r['id'],r['block']):r for r in rows(home/'A06/coverage.csv')}
    earlier = {r['id']:r for r in rows(home/'A03/engineering/Data/Blocks.csv')}
    registered = rows(old/'roster.csv')
    with zipfile.ZipFile(archive) as z:
        hashes = {}
        for r in registered:
            i = int(r['id'])
            hashes[i] = hashlib.sha256(z.read(index[i]['member'])).hexdigest()
            assert hashes[i] == r['sha256'] == index[i]['sha256']
        assert len(hashes)==45 and len(set(hashes.values()))==44 and hashes[135]==hashes[136]
        for i in range(146,154):
            assert hashlib.sha256(z.read(index[i]['member'])).hexdigest()==index[i]['sha256']
    root = kit/'servants'
    art = root/'art'
    inventory = {p:h for h,p in (r.split('  ',1) for r in (kit/'SHA256SUMS').read_text().splitlines())}
    checked = {}

    def verify(path):
        key = path.relative_to(kit).as_posix()
        if key not in checked:
            checked[key] = digest(path)
            assert checked[key]==inventory[key], key
        return checked[key]

    # Disassemble the actual packed registration, including overlays.
    pages = {}
    for p in (art/'originals').glob('*.json'):
        verify(p)
        j = json.loads(p.read_bytes())
        assert j['order']==ORDER
        for g,grp in j['groups'].items():
            for name,clip in grp['clips'].items():
                b,n,contact,frames,*offsets = clip
                counts = [n]*6
                if offsets:
                    edges, = offsets
                    counts = [y-x for x,y in zip(edges,edges[1:])]
                    assert edges[0]==0 and len(counts)==6 and min(counts)>0
                assert len(frames)==sum(counts)
                paths = sorted(set(grp['pages'][r[0]] for r in frames))
                pages[j['id'],b] = (g,name,counts,contact,' '.join(paths),
                                   ' '.join(verify(p.parent/f) for f in paths),'Fallback')
    hook = root/'mapper/road_models.mjs'
    verify(hook)
    for skin,bank in raw(hook,'const installed = ').items():
        assert bank['order'].split()==ORDER
        for name,row in bank['clips'].items():
            assert all(len(k)==6 for k in row['keys'])
            paths = sorted({bank['pages'][layer[0]] for k in row['keys'] for pair in k for layer in pair})
            pages[bank['actor'],row['block']] = ('native',name,[len(row['keys'])]*6,
                row.get('contact'),' '.join(paths),' '.join(verify(art/'sculpt'/f) for f in paths),'Refinement')
    rat = root/'engine/rat.js'
    base = raw(rat,'roadFauna.install(')
    for sid,skin,pairs in [(100,'Deathclaw',dict(idle=0,walk=1,dodge=3,hit=4,rear=5,attack=6,riseFront=7,rise=8,down=10,downFront=11)),
                           (115,'Gecko',dict(fallFront=11,riseFront=21,downFront=25))]:
        for name,b in pairs.items():
            if name in base[skin] and (sid,b) not in pages:
                cells = base[skin][name]
                assert len(cells)%6==0
                pages[sid,b] = ('native',name,[len(cells)//6]*6,None,'rat.js',verify(rat),'Fallback')
    records=[]
    for r in rows(old/'actions.csv'):
        sid,b = int(r['id']),int(r['strip'])
        key = str(sid)+'-'+str(b)
        grid = grids[str(sid)][b]
        prev = prior[str(sid),str(b)]
        assert sid==136 or key in earlier
        status = 'Not applicable' if r['final']=='alias' or grid['rows']==1 else 'Missing'
        g,name,count,cue,page,sha=r['group'],r['request'],[0]*6,None,'',''
        if (sid,b) in pages:
            g,name,count,cue,page,sha,status = pages[sid,b]
        elif r['page']:
            page=r['page']
            path = root/page if page.startswith('engine/') else art/page
            sha=verify(path)
            status='Fallback' if r['final']=='C01 native' else 'Refinement'
            count=[1 if grid['rows']==1 and grid['label'].startswith('Lay') else grid['cols']]*6
        elif grid['kind']=='sequence' and sid in (104,115,120) and b in {104:(7,8),115:(11,21),120:(13,14)}[sid]:
            status='Recoverable'
        for d,h in enumerate(ORDER):
            records.append(dict(id=key,actor=r['actor'],label=r['action'],direction=h,group=g,
                request=name,keys=count[d],cue=cue,source=hashes[sid],shape=prev['layout'],
                prior=r['final'],status=status,page=page,sha256=sha))
    write(out/'directions.csv',records)
    male = root/'engine/male.js'
    verify(male)
    cast = raw(male,'window.fieldMotion=fieldClips(')['cast']
    outfits=[]
    for r in rows(old/'cast.csv'):
        item=cast[r['actor']][r['request']]
        assert item['src']==r['src'] and verify(root/item['src'])==r['sha']
        assert len(item['frames'])==int(r['keys']) and all(len(row)==6 for row in item['frames'])
        for h in ORDER:
            outfits.append(dict(**r,direction=h,qualification='Fallback' if 'original' in r['status'] else 'Refinement'))
    write(out/'outfits.csv',outfits)
    write(out/'holds.csv',rows(old/'holds.csv'))
    write(out/'roster.csv',registered)
    (out/'verified.json').write_text(json.dumps(checked,indent=1))
    print(len(records)//6,'source entries,',len(outfits)//6,'cast requests,',len(checked),'verified installed files')


if __name__=='__main__':
    audit(*map(Path,sys.argv[1:]))
