"""An atomic equipment issue. A partial set must leave the previous game intact."""
from pathlib import Path
from hashlib import sha256
import json,re

HERE=Path(__file__).resolve().parent
GROUPS=('heavy','rocketLauncher')
ACTORS=('Vault','Combat','Metal','Jacket','Leather','T51b')


def read(path):
    return json.loads(path.read_bytes())


def sha(path):
    return sha256(path.read_bytes()).hexdigest()


def decor(cell):
    # Atlas rectangles, shadow bounds, exhaust and muzzle markers may move.
    # No head, body, support, wrist, foot or pivot change is authorized.
    return (cell['view'],cell['ppm'],'light' in cell,
            {k:v for k,v in cell['joints'].items() if k not in ('muzzle','butt')})


def paired(old,new):
    assert not new['partial']
    for field in ('clock','actor','key','prop','keys','samples','head_local','head_raster'):
        assert old[field]==new[field],(old['actor'],old['key'],field)
    for field in ('source','weights','texture','pixels_per_metre'):
        assert old['verification'][field]==new['verification'][field]
    for a,b in zip(old['frames'],new['frames'],strict=True):
        assert len(a)==len(b)==6
        assert list(map(decor,a))==list(map(decor,b)),(old['actor'],old['key'])
    return len(new['frames'])


def check_style(src,dst,record):
    a,b=read(src),read(dst)
    assert a['views']==b['views'] and b['plate']==record
    for left,right in zip(a['samples'],b['samples'],strict=True):
        for k in ('group','local','rotation_deg'):assert left[k]==right[k]
    assert a['index'].keys()==b['index'].keys()
    for k,v in a['index'].items():assert v[::2]==b['index'][k][::2]


def replace(work,name,layers):
    assert re.fullmatch(r'[A-Za-z0-9_-]+',name)
    ledger=read(work/'metrics'/(name+'-bank.json'))
    choices={(r['actor'],r['key']):r for r in ledger}
    assert len(choices)==len(ledger)==128
    masters={a:read(work/'masters'/name/a/'manifest.json')['entries'] for a in ACTORS}
    changes={};models={};removed={};out=[];keys=0
    location=work/'bakes';styles=work/'registration'/name
    for rows,root,cache in layers:
        keep=[]
        for row in rows:
            actor,k=row['actor'],row['key']
            kind=k.split('/')[0]
            if actor not in ACTORS or kind not in GROUPS:
                keep.append(row)
                continue
            fresh=choices.pop((actor,k))
            entry=masters[actor][k]
            path=actor+'/'+k.replace('/','-')+'.json'
            base=root/row.get('atlas','native10')/path
            target=location/name/path
            assert entry['receipt']==sha(base)
            old,next_page=read(base),read(target)
            assert entry['base']==old['revision']==row['revision']
            assert next_page['revision']==fresh['revision']==entry['revision']
            assert next_page['head_local']<1.e-10 and next_page['head_raster']<6.e-7
            proof=next_page['verification']['equipment']
            recipes=[sha(HERE/'ordnance.py')]
            # The first issue ran these two complete sets before adding
            # the separate held reactions on the remaining four suits.
            if actor in ('Vault','T51b'):
                recipes.append('16a0784d97955ad59745bed19027e3bfbc5d8f9ebc5db4434dce6845c8e8811f')
            assert proof['recipe'] in recipes
            assert proof['models'][kind]==entry['profile']!=entry['stock']
            assert models.setdefault(kind,entry['profile'])==entry['profile']
            keys+=paired(old,next_page)
            plate=sha(target)
            if actor!='T51b':check_style(cache/path,styles/path,plate)
            before='art/takes/'+actor+'/'+old['atlas']['file']
            assert sha(base.with_name(old['atlas']['file']))==old['atlas']['sha256']
            removed[before]=entry['receipt']
            changes.setdefault(actor,{})[k]=dict(parent=entry['base'],receipt=plate,
                previous=before,installed='art/takes/'+actor+'/'+next_page['atlas']['file'])
        if keep:out.append((keep,root,cache))
    assert not choices and set(changes)==set(ACTORS)
    for actor,records in changes.items():
        assert len(records)==(20 if actor in ('Vault','T51b') else 22)
    assert len(removed)==128
    out.append(([dict(r,atlas=name) for r in ledger],location,styles))
    return out,dict(source=name,models=models,changes=changes,exposures=keys,removed=removed)
