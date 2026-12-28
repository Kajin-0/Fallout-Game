"""Build a new self-contained private regional kit from a screened stage.

Reuse only the approved regional map kit and launchers. Recompute the current
dependency closures, source aliases and every checksum. No old shell, art,
player scripts or donor game data are carried forward implicitly.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

TOOLS=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(TOOLS/'fidelity'))
from portable import install,practice
from install import digest,encoded,path,require,MEDIA


def build(base,stage,out):
    require(not out.exists() and not out.resolve().is_relative_to(install.SOURCE),'Use a fresh private destination')
    require(stage.is_dir() and not stage.is_symlink(),'Expected a staged root')
    receipt=json.loads((stage/'receipt.json').read_bytes())
    revision=receipt['git']
    require(re.fullmatch('[0-9a-f]{40}',revision),'Unidentified stage')
    require(receipt['sfx']['counts']=={'SFX':78,'EXTRAS32':4} and
            receipt['sfx']['unique']==81 and receipt['R07']['lines']==13,'Private edition required')
    root=stage/'servants'
    donor=install.read_index(base)
    def read(name):
        p=base/path(name)
        require(p.resolve()==p and p.is_file(),'Expected an independent donor file')
        data=p.read_bytes()
        require(digest(data)==donor[name],'Donor hash mismatch '+name)
        return data
    deps=json.loads(subprocess.check_output(['node',str(install.ENTRY/'regions.mjs'),str(base/'kit/catalog.json')]))
    media,index,aliases,seen={},{},{},{}
    size=0
    def put(name,data):
        nonlocal size
        ext=path(name).suffix
        require(name not in index and name not in aliases,'Collision '+name)
        key=digest(data)
        if ext in MEDIA:
            id=(name.split('/')[0],ext,key)
            if id in seen:
                aliases[name]=seen[id]
                return
            seen[id]=name
            media[name]=[key,len(data)]
        install.emit(out,name,data)
        index[name]=key
        size+=len(data)
    for name in install.SUPPORT+list(install.SCRIPTS)+[v+'.cmd' for v in install.SCRIPTS]:
        put(name,read(name))
    for name in sorted(donor):
        if name.startswith('kit/'):
            put(name,read(name))
    for source,target in json.loads(read('ART-ALIASES.json')).items():
        if source.startswith('kit/'):
            require(target in index and target.startswith('kit/') and source not in index,'Unexpected map alias')
            aliases[str(path(source))]=target
    tracked=subprocess.check_output(['git','ls-files','-z','servants/index.html','servants/data','servants/art',
                                     'servants/mapper','servants/engine'],cwd=install.SOURCE).decode().split('\0')
    extra=[str(p.relative_to(stage)) for p in (root/'art/takes').rglob('*.webp')]
    require(len(extra)==receipt['takes']+len(receipt.get('additions',[])),'Missing production pages')
    for name in sorted(set(tracked+extra)-{''}):
        buf=(stage/path(name)).read_bytes()
        if name.startswith('servants/engine/'):
            require(digest(buf)==receipt['engine'][path(name).name],'Engine drift '+name)
        put(name,buf)
    put('servants/mapper/practice.html',practice((root/'index.html').read_bytes()))
    put('REVISION.txt',(revision+'\n').encode())
    put('ART-ALIASES.json',encoded(aliases))
    put('dependencies/media.json',encoded(media))
    for key,group in deps.pop('regions').items():
        sources={name:aliases.get(name,name) for name in group['static']}
        group['content']={k:media[v][0] for k,v in sources.items()}
        group['installedBytes']=sum(media[v][1] for v in set(sources.values()))
        put('dependencies/regions/'+key+'.json',encoded(group))
    deps['optional']=sorted(set(deps['optional'])|set(extra))
    for k in ('shared','optional','districtMotion'):
        require(all(aliases.get(n,n) in media for n in deps[k]),'Missing bank '+k)
    put('dependencies/common.json',encoded(deps))
    inventory=''.join(index[k]+'  '+k+'\n' for k in sorted(index)).encode()
    install.emit(out,'SHA256SUMS',inventory)
    require(install.check(out)==index,'Incomplete distribution')
    return dict(revision=revision,files=len(index),pages=len(extra),bytes=size+len(inventory),
                inventory=digest(inventory),aliases=len(aliases),media=len(media))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for item in ('base','stage','output'):
        parser.add_argument(item,type=Path)
    options=parser.parse_args()
    print(json.dumps(build(options.base.resolve(),options.stage.resolve(),options.output.resolve())))
