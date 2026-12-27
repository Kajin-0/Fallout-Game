"""Assemble a fresh private game view, verifying each prior release layer.

The accepted overlay registry, style masks and actor atlas remain immutable.
New controls and game pages must be explicitly selected. Gallery assets are
never scanned into production. Run from the project root.
"""
from pathlib import Path
from hashlib import sha256
import re,sys,json,argparse

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'fidelity'))
from stage import stage
from register import extend

SUITS=('Vault','Combat','Metal','Jacket','Leather')


def sha(p):
    return sha256(p.read_bytes()).hexdigest()


def read(p):
    return json.loads(p.read_bytes())


def local(cache,dest,actor,key):
    src=cache/actor/(key.replace('/','-')+'.json')
    to=dest/actor/src.name
    assert src.is_file() and not to.is_symlink() and not to.exists()
    assert to.parent.resolve().parent==dest and re.fullmatch(r'\w+/\w+',key)
    to.parent.mkdir(exist_ok=True)
    to.symlink_to(src.resolve())


def build(path,old,prev,here,tags,city=True,more=None,*,sfx_donor,ordnance=None,share_pages=False):
    root=Path.cwd()
    from portable import sound_tables
    assert not sfx_donor.resolve().is_relative_to(root)
    cues,proof=sound_tables(sfx_donor)
    if proof['counts']!={'SFX':78,'EXTRAS32':4} or proof['unique']!=81:
        raise ValueError('Wrong private SFX edition')
    assert (root/'servants/tools/coverage').resolve()==HERE
    assert all(not root.is_relative_to(p) and not p.is_relative_to(root) for p in [path,here])
    assert path.is_relative_to(here) and not path.exists()
    assert not any(here.is_relative_to(p) or p.is_relative_to(here) for p in [prev,old])
    path.parent.mkdir(parents=True,exist_ok=True)
    prod=read(prev/'engineering/Data/Production.json')
    assert prod['bank']==sha(prev/'masters/projected80.json')
    assert prod['registry']==sha(prev/'builds/v83/build.json')
    before=read(prev/'builds/v83/build.json')
    extra=[]
    cache=here/'cache'/('view-'+path.name)
    cache.mkdir(parents=True,exist_ok=False)
    def attach(rows,store,indices):
        groups={}
        for record in rows:
            actor=record['actor'];key=record['key']
            source=store/record.get('atlas','native10')
            if actor!='T51b':local(indices,cache,actor,key)
            groups.setdefault((source,actor),[]).append(key)
        extra.extend([[str(d),','.join(keys),actor] for (d,actor),keys in groups.items()])
    layers=[(read(prev/'masters/projected80.json'),prev/'bakes',prev/'registration/projected83')]
    for tag in tags:
        assert re.fullmatch(r'[A-Za-z0-9_-]+',tag)
        records=read(here/'metrics'/(tag+'-bank.json'))
        for r in records:
            page=read(here/'bakes'/tag/r['actor']/(r['key'].replace('/','-')+'.json'))
            assert page['revision']==r['revision'] and not page['partial']
            assert r['actor'] in (*SUITS,'Peasant','T51b') and page['head_raster']<6e-7 and page['head_local']<1e-10
            r['atlas']=tag
        layers.append((records,here/'bakes',here/'registration'/tag))
    issue={'removed':{},'changes':{}}
    if ordnance:
        from class_patch import replace
        layers,issue=replace(here,ordnance,layers)
    for rows,store,indices in layers:attach(rows,store,indices)
    stage(path,old/'bakes/registered-3/Combat',prev/'bakes/native10',[],extra,
          [cache,prev/'metrics/views1.json'],prev/'bakes/animals2',prev/'bakes/olive3',private=(cues,proof))
    result=read(path/'build.json')
    assert before['overlays']==result['overlays']
    for name,row in before['takes'].items():
        if name in issue['removed']:
            assert name not in result['takes'] and row['receipt']==issue['removed'][name]
        else:assert result['takes'][name]==row
    if ordnance:
        for actor,group in issue['changes'].items():
            for clip,item in group.items():
                assert result['takes'][item['installed']]['receipt']==item['receipt']
        result['ordnance']=issue
        (path/'build.json').write_text(json.dumps(result,indent=1)+'\n')
    for actor,clips in before['actors'].items():assert set(clips)<=set(result['actors'][actor])
    for actor,clips in before['styles']['actors'].items():
        for key,record in clips.items():
            new=result['styles']['actors'][actor][key]
            if key in issue['changes'].get(actor,{}):
                assert dict(new,receipt=record['receipt'])==record
            else:assert new==record
    for key in ('before','calibration','textures'):assert result['styles'][key]==before['styles'][key]
    opts=dict(floors=old/'bakes/floor-v1',ends=here/'bakes/break01',actors=(*SUITS[1:],'Peasant'))
    if city:opts['workwear']=(here/'bakes/women01',here/'metrics/workwear-match.json')
    opts['trail']=prev/'bakes/animals2'
    if more:opts.update(more)
    extend(path,**opts)
    if share_pages:
        from share_pages import compact
        compact(path)
    view=read(path/'build.json')
    print('Verified original overlays and',len(view['takes']),'on-demand pages',view['runtime'])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('dest','a01','a02','a03'):p.add_argument(k,type=Path)
    p.add_argument('--overlay',nargs='*',default=[])
    p.add_argument('--ordnance')
    p.add_argument('--share-pages',action='store_true',
                   help='Coalesce exact layers decoded together after source checks')
    p.add_argument('--blast',type=Path)
    p.add_argument('--adult',type=Path)
    p.add_argument('--caravan',type=Path)
    p.add_argument('--sfx-donor',type=Path,required=True)
    p.add_argument('--stance',type=Path)
    p.add_argument('--shell',type=Path)
    p.add_argument('--chunk',type=Path)
    p.add_argument('--lair',type=Path)
    a=p.parse_args()
    build(a.dest.resolve(),a.a01.resolve(),a.a02.resolve(),a.a03.resolve(),a.overlay,more=dict(blast=a.blast,adult=a.adult,caravan=a.caravan,stance=a.stance,lair=a.lair,shell=a.shell,chunk=a.chunk),sfx_donor=a.sfx_donor,ordnance=a.ordnance,share_pages=a.share_pages)
