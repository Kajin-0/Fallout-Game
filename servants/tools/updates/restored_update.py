"""Cumulative private M01 overlay for reviewed independent creature rigs."""
import argparse
import json
from pathlib import Path
import sys
import zipfile

from PIL import Image

from complete import ROOT, SUMS, digest, inventory, require, source
from detection_update import INPUTS, TITLE as DETECTION_TITLE, build
from encounters import emit, git
from fauna import RECOVERY, SHEETS
from original_update import states
from recovery_update import ROAD, REST, city, sums
from road_overlay import DETECTION, store

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from stage_guard import writable

TITLE = 'A08-Restored'
BASE = '5dec348663c7917fc17e7a90d4a9f9df213ee278'
PRIOR = 'e58bde1c32c1dafe08732aa69a013c8495606b98c85287c8a56b69e27eb54813'
WARD = '4b069965eea5db9567c447c9b0a4aff6fca047e0'
WARD_SUMS = 'b9ca11f788b67acff7644e6d2417ce1d15289cad33acc3c161bc42e0545212b2'
WARD_FILES = {'servants/mapper/'+name+'.mjs' for name in
              ('editor','district-palettes','survey/civic','survey/intake','survey/workplaces')}
HOOK = 'servants/mapper/restored.mjs'
FILES = {HOOK,'servants/mapper/runtime.js','servants/mapper/sheets.mjs','servants/engine/rat.js'}
IDS = {'Deathclaw':100,'Brahmin':102,'SuperMutant':109,'Ghoul':105}


def specs(base,actor):
    if actor=='Deathclaw':
        indices=dict(idle=0,walk=1,dodge=3,hit=4,rear=5,attack=6,riseFront=7,rise=8,down=10,downFront=11)
        return {indices[name]:('Body',name,[rect[-1]]*6,5 if name=='attack' else None)
                for name,rect in {**SHEETS[actor][2],**RECOVERY[actor]}.items()}
    table=json.loads((base/'servants/art/originals'/(actor+'.json')).read_bytes())
    by_block={}
    for group,takes in table['groups'].items():
        for name,(block,n,contact,_,*wrapped) in takes['clips'].items():
            edges=wrapped[0] if wrapped else [i*n for i in range(7)]
            by_block[block]=(group,name,[b-a for a,b in zip(edges,edges[1:])],contact)
    return by_block


def pages(base,folder,selected,data):
    banks={}
    require(selected and set(selected)<=IDS.keys(),'Invalid cast')
    for actor,approval in selected.items():
        sid=IDS[actor]
        registered=specs(base,actor)
        clips=[]
        for b,sha in sorted(approval['pages'].items(),key=lambda pair:int(pair[0])):
            prefix=f'{sid}-{int(b)}'
            raw=(folder/(prefix+'.json')).read_bytes()
            require(digest(raw)==sha,'Changed registration '+prefix)
            row=json.loads(raw)
            require(row['actor']==actor and row['sid']==sid and row['block']==int(b)
                    and row['master']==approval['master'] and row['page']==prefix+'.webp',prefix)
            require((row['group'],row['name'],list(map(len,row['frames'])),row['contact'])
                    ==registered[int(b)],'Different native keys '+prefix)
            path=folder/row['page']
            blob=path.read_bytes()
            require(digest(blob)==row['sha256'],'Changed render '+prefix)
            with Image.open(path) as image:
                require(image.size==(row['width'],row['height']) and image.mode=='RGBA',prefix)
                image.load()
                for line in row['frames']:
                    for x,y,w,h,a,c in line:
                        require(0<=x<x+w<=image.width and 0<=y<y+h<=image.height and
                                image.crop((x,y,x+w,y+h)).getbbox() is not None,prefix)
            data['servants/art/restored/'+row['page']]=blob
            clips.append({k:v for k,v in row.items() if k not in ('master','actor','sha256')})
        require(clips,actor)
        banks[actor]=clips
    return json.dumps(banks,separators=(',',':')).encode()


def ward(base):
    # Reproduce the published stock ward from the earlier M01 overlay.
    before=(base/SUMS).read_bytes()
    require(digest(before)==PRIOR,'Unexpected prior road inventory')
    rows=inventory(before)
    files={}
    for name in sorted(WARD_FILES):
        if name in rows:
            require(digest(source(BASE,name))==rows[name]==digest((base/name).read_bytes()),name)
        else:
            require(not (base/name).exists(),name)
        files[name]=source(WARD,name)
        rows[name]=digest(files[name])
    files[SUMS]=sums(rows)
    require(digest(files[SUMS])==WARD_SUMS,'Unexpected stock ward inventory')
    return files


def changes(rev,base,folder):
    git('merge-base','--is-ancestor',BASE,rev)
    diff=git('diff','--name-only',BASE,rev,'--','servants/engine','servants/mapper','servants/data')
    changed={p for p in diff.splitlines() if p.endswith(('.js','.mjs')) and
             not Path(p).name.startswith(('test_','test-'))}
    git('merge-base','--is-ancestor',WARD,rev)
    require(changed==FILES|WARD_FILES,'Review runtime changes '+str(changed^(FILES|WARD_FILES)))
    before=(base/SUMS).read_bytes()
    require(digest(before)==PRIOR,'Expected the A08 road recovery installation')
    rows=inventory(before)
    data=ward(base)
    del data[SUMS]
    for name in data:
        require(source(rev,name)==data[name],'Reconcile stock ward '+name)
    approvals=json.loads((folder/'selection.json').read_bytes())
    manifest=pages(base,folder,approvals,data)
    require(not rows.keys() & (data.keys()-WARD_FILES),'Unexpected previous modeled pages')
    for f in sorted(FILES):
        new=source(rev,f)
        if f==HOOK:
            mark=b'/* private restored clips */ null'
            require(new.count(mark)==1 and f not in rows,f)
            data[f]=new.replace(mark,manifest)
        else:
            prior=(base/f).read_bytes()
            original=source(BASE,f)
            require(digest(prior)==rows[f] and prior.startswith(original),f)
            if not f.endswith('/rat.js'):
                require(prior==original,f)
            data[f]=new+prior[len(original):]
    rows.update({k:digest(v) for k,v in data.items()})
    data[SUMS]=sums(rows)
    return data


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    for arg in ('m01','p02a_zip','p02b_zip','p02c_inventory','p02d','creatures','exits',
                'claimant','originals','issue','road','rest','previous','pages','output'):
        cli.add_argument(arg,type=Path)
    mode=cli.add_mutually_exclusive_group()
    for flag in ('--test','--check','--overlay'):
        mode.add_argument(flag,action='store_true')
    mode.add_argument('--qualify',action='store_true',
                      help='Create, verify and test every supported base with one history reconstruction')
    a=cli.parse_args()
    out=writable(a.output).resolve()
    require(out.is_dir() and not out.is_relative_to(ROOT),'Prepare an empty private output')
    rev=git('rev-parse','HEAD')
    if a.overlay:
        require(not list(out.iterdir()),'Use an empty output folder')
        for name,data in changes(rev,a.previous,a.pages).items():
            store(out/name,data)
        return
    old=(a.m01,a.p02a_zip,a.p02b_zip,a.p02c_inventory,a.p02d)
    recent=(a.creatures,a.exits,a.claimant,a.originals,a.issue,a.road,a.rest,a.previous)
    extra=[('A07-Road-Actors',ROAD),('Normal-Rest',REST),('A08-Road-Recovery',PRIOR)]
    verifiers,versions=states(old,recent,INPUTS+extra)
    versions[DETECTION_TITLE]=build({n:r for n,r in versions.items() if n not in dict(extra)},a.issue,DETECTION)
    versions['VC02']={**versions['Normal-Rest'],**city(a.rest)}
    versions['LD01']={**versions['A08-Road-Recovery'],**ward(a.previous)}
    archive=out/(TITLE+'.zip')
    def installers():
        from test_encounters import exercise
        exercise(*old,archive,out/'install',title=TITLE,versions=versions)
    if a.test:
        return installers()
    delta={**versions['A08-Road-Recovery'],**changes(rev,a.previous,a.pages)}
    if not a.check:
        require(not archive.exists(),'Use a fresh private directory')
        emit(verifiers,versions,delta,rev,out,TITLE,
             'Includes the stock ward, prior city and road updates, private sound and normal female rest.\n')
    if a.check or a.qualify:
        prefix=TITLE+'/Payload/'
        with zipfile.ZipFile(archive) as z:
            require(sorted(f for f in z.namelist() if f.startswith(prefix))==sorted(prefix+k for k in delta),'Payload')
            for k,v in delta.items():
                require(z.read(prefix+k)==v,k)
        print('Checked',len(delta),digest(delta[SUMS]))
    if a.qualify:
        installers()


if __name__=='__main__':
    main()
