"""Apply the reviewed private motion pages to an independent copy of M01.

Inputs are the intact A05-R02 stage, its public revision, and the output
from road_pages.py. Merge only reviewed runtime sources with private packs.
"""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys
import tempfile

from complete import ROOT, SUMS, digest, inventory, require, source
from encounters import git
from fauna import private_bank
from detection_update import modules, MODULES

BASE='37996c56f8a413aac35bdf2672133ad84913fd30'
DETECTION='85932a432efe648fdfac3b545ec07b8c39741a91'
HOOK='servants/mapper/road_models.mjs'
FILES={HOOK,'servants/mapper/sheets.mjs','servants/mapper/runtime.js','servants/engine/dog.js','servants/engine/rat.js'}
MARK=b'/* local road pages */ null'


def store(path, data):
    require(not path.is_symlink(),str(path))
    path.parent.mkdir(exist_ok=True,parents=True)
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        f.write(data)
    os.replace(f.name,path)


def overlay(base,target,pages,revision):
    require(base!=target and not target.is_relative_to(ROOT),'Use a separate private installation')
    git('merge-base','--is-ancestor',BASE,revision)
    rows=inventory((base/SUMS).read_bytes())
    previous=inventory((target/SUMS).read_bytes())
    manifest=(pages/'manifest.json').read_bytes()
    receipts=json.loads((pages/'audit.json').read_bytes())
    git('merge-base','--is-ancestor',DETECTION,revision)
    changed={f for f in git('diff','--name-only',BASE,revision,'--','servants/engine',
             'servants/mapper','servants/data').splitlines() if f.endswith(('.js','.mjs')) and
             not Path(f).name.startswith(('test_','test-'))}
    require(changed==FILES|MODULES,'Review runtime paths '+str(changed^(FILES|MODULES)))
    delta=dict(modules(base,rows,DETECTION))
    for name in MODULES:
        require(source(DETECTION,name)==source(revision,name),name)

    for bank in json.loads(manifest).values():
        for name in bank['pages']:
            require(name==Path(name).name and name.endswith('.webp'),name)
            data=(pages/name).read_bytes()
            require(digest(data)==receipts[name]['sha256'],name)
            delta['servants/art/sculpt/'+name]=data
    for name in sorted(FILES):
        data=source(revision,name)
        if name==HOOK:
            require(data.count(MARK)==1,'Review motion hook')
            data=data.replace(MARK,manifest)
        else:
            installed=(base/name).read_bytes()
            require(digest(installed)==rows[name],name)
            original=source(BASE,name)
            if installed!=original:
                with tempfile.TemporaryDirectory() as tmp:
                    before,after=Path(tmp)/'before',Path(tmp)/'after'
                    before.write_bytes(original)
                    after.write_bytes(data)
                    data=subprocess.check_output(['git','merge-file','-p',base/name,before,after])
        if name=='servants/engine/rat.js':
            # Replace exactly the terminal inline plate, preserving the packed
            # rat and all independently installed engine changes above it.
            prefix,tag,end=data.rpartition(b'\nroadFauna.install(')
            require(tag and end.strip().endswith(b'");') and b'\n' not in end.strip(),name)
            data=prefix+private_bank(defence=True)
        delta[name]=data
    require((previous.keys()-rows.keys())<=delta.keys(),'Check additional local files')
    for name,data in delta.items():
        dest=target/name
        require(dest.resolve().is_relative_to(target),name)
        if dest.exists():
            require(hashlib.file_digest(dest.open('rb'),'sha256').hexdigest()==previous.get(name),name)
        rows[name]=digest(data)
    for name,data in delta.items():
        store(target/name,data)
    store(target/SUMS,''.join(f'{rows[n]}  {n}\n' for n in sorted(rows)).encode())
    print(revision,len(delta),digest((target/SUMS).read_bytes()))


if __name__=='__main__':
    overlay(*(Path(p).resolve() for p in sys.argv[1:]),git('rev-parse','HEAD'))
