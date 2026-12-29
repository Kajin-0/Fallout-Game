"""Build one reversible private animal update over the accepted rest correction."""
import argparse
import json
import os
from pathlib import Path
import zipfile

from complete import ROOT, SUMS, digest, inventory, require, source
from detection_update import INPUTS, TITLE as DETECTION_TITLE, build
from encounters import emit, git
from fauna import private_bank
from original_update import states
from recovery_pages import herd
from road_overlay import DETECTION, HOOK, MARK, store

TITLE = 'A08-Road-Recovery'
BASE = '464ffa88224fa6c4ce9c7f0700418db48231472b'
ROAD = '410592d4e68b3371714b1244524ea442c3d37e7a54b9e802b3bbbe0909941d4d'
REST = '921c33928c319263c458dc8e64d160665094cae21d264d20c6665e5ecbc9774e'
CITY = 'bce679b1456fb78ed26b80ea4b80eaccdd0ca7df'
CITY_SUMS = '4d7f78eed4c8fd22766b2e92c2348807904202ba52092ca2d6e09c14293d5855'
DISTRICTS = {'servants/engine/world_scroll.js','servants/mapper/render.mjs'} | {
    'servants/mapper/frontier/districts/'+name+'.mjs' for name in ('duty','municipal')} | {
    'servants/mapper/survey/'+name+'.mjs' for name in ('civic','edition','foreground','intake','workplaces')}
FILES = {'servants/engine/'+s+'.js' for s in ('modules','dog','rat')} | {
    'servants/mapper/runtime.js','servants/mapper/sheets.mjs',HOOK}


def sums(rows):
    return ''.join(f'{rows[n]}  {n}\n' for n in sorted(rows)).encode()


def city(rest):
    # Reproduce the published civic overlay from source, independently
    # of any work in progress in another checkout or private staging area.
    initial=(rest/SUMS).read_bytes()
    require(digest(initial)==REST,'Expected the normal female rest installation')
    rows=inventory(initial)
    delta={}
    for f in sorted(DISTRICTS):
        if f in rows:
            require(digest(source(BASE,f))==rows[f] and digest((rest/f).read_bytes())==rows[f],f)
        else:
            require(not (rest/f).exists(),f)
        delta[f]=source(CITY,f)
        rows[f]=digest(delta[f])
    delta[SUMS]=sums(rows)
    require(digest(delta[SUMS])==CITY_SUMS,'Unexpected city overlay')
    return delta


def changes(rev,rest,pages):
    git('merge-base','--is-ancestor',BASE,rev)
    paths = git('diff','--name-only',BASE,rev,'--','servants/engine','servants/mapper','servants/data')
    changed = {p for p in paths.splitlines() if p.endswith(('.js','.mjs')) and
               not Path(p).name.startswith(('test_','test-'))}
    git('merge-base','--is-ancestor',CITY,rev)
    require(changed==FILES|DISTRICTS,'Review runtime changes '+str(changed^(FILES|DISTRICTS)))
    initial=(rest/SUMS).read_bytes()
    require(digest(initial)==REST,'Expected the normal female rest installation')
    rows=inventory(initial)
    data=city(rest)
    data.pop(SUMS)  # The new inventory covers payload files only.
    for f in DISTRICTS:
        require(data[f]==source(rev,f),'Reconcile new city changes in '+f)
    manifest=(pages/'manifest.json').read_bytes()
    receipts=json.loads((pages/'audit.json').read_bytes())
    folder='servants/art/sculpt/'
    for name,receipt in receipts.items():
        require(name==Path(name).name and name.endswith('.webp') and folder+name not in rows,name)
        image=(pages/name).read_bytes()
        require(digest(image)==receipt['sha256'],name)
        data[folder+name]=image
    for f in sorted(FILES):
        old=(rest/f).read_bytes()
        original=source(BASE,f)
        new=source(rev,f)
        require(digest(old)==rows[f],f)
        if f==HOOK:
            require(new.count(MARK)==1 and original.count(MARK)==1,f)
            banks=json.loads(manifest)
            prior=json.JSONDecoder().raw_decode(old.split(b'const installed = ',1)[1].decode())[0]
            for actor,bank in prior.items():
                current=banks[actor]
                require(current['pages'][:len(bank['pages'])]==bank['pages'],actor)
                for key,clip in bank['clips'].items():
                    require(current['clips'][key]==clip,key)
            for bank in banks.values():
                for name in bank['pages']:
                    path=folder+name if name!='../takes/Dog/Trail.webp' else 'servants/art/takes/Dog/Trail.webp'
                    require(path in data or (path in rows and digest((rest/path).read_bytes())==rows[path]),name)
            new=new.replace(MARK,manifest)
        elif f.endswith('/rat.js'):
            require(old==original+private_bank(defence=True),'Unexpected fauna registration')
            new+=private_bank(defence=True,recovery=True)
        else:
            require(old==original,'Unexpected overlay '+f)
        data[f]=new
    path='servants/art/originals/'
    for name,value in herd(os.environ['GATE_CHARACTERS'],rest/path).items():
        require(rows[path+name]==digest((rest/path/name).read_bytes()),name)
        data[path+name]=value
    rows.update({k:digest(v) for k,v in data.items()})
    require(SUMS not in rows,"Inventory cannot include itself")
    data[SUMS]=sums(rows)
    return data


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ('m01','p02a_zip','p02b_zip','p02c_inventory','p02d','creatures','exits',
                'claimant','originals','issue','road','rest','pages','output'):
        parser.add_argument(arg,type=lambda p:Path(p).resolve())
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--test',action='store_true')
    mode.add_argument('--check',action='store_true')
    mode.add_argument('--overlay',action='store_true',help='Write changed files to an empty private folder')
    args=parser.parse_args()
    out=args.output
    require(out.is_dir() and not out.is_relative_to(ROOT),'Prepare a private output directory')
    rev=git('rev-parse','HEAD')
    if args.overlay:
        require(not list(out.iterdir()),'Use an empty output folder')
        for name,data in changes(rev,args.rest,args.pages).items():
            store(out/name,data)
        return
    old=(args.m01,args.p02a_zip,args.p02b_zip,args.p02c_inventory,args.p02d)
    recent=(args.creatures,args.exits,args.claimant,args.originals,args.issue,args.road,args.rest)
    verifiers,versions=states(old,recent,INPUTS+[('A07-Road-Actors',ROAD),('Normal-Rest',REST)])
    versions[DETECTION_TITLE]=build({n:r for n,r in versions.items() if n not in ('A07-Road-Actors','Normal-Rest')},args.issue,DETECTION)
    versions['VC02']={**versions['Normal-Rest'],**city(args.rest)}
    archive=out/(TITLE+'.zip')
    if args.test:
        from test_encounters import exercise
        exercise(*old,archive,out/'install',title=TITLE,versions=versions)
        return
    delta={**versions['Normal-Rest'],**changes(rev,args.rest,args.pages)}
    if args.check:
        prefix=TITLE+'/Payload/'
        with zipfile.ZipFile(archive) as z:
            names=[f for f in z.namelist() if f.startswith(prefix)]
            require(sorted(names)==sorted(prefix+k for k in delta),'Unexpected payload files')
            for k,v in delta.items():
                require(z.read(prefix+k)==v,k)
        print('Checked',len(delta),digest(delta[SUMS]))
    else:
        require(not archive.exists(),'Use a new private folder')
        emit(verifiers,versions,delta,rev,out,TITLE,
             'Includes VC02, the A07 road actors, normal female rest and animal recovery pages.\n')


if __name__=='__main__':
    main()
