"""Seed an incremental staging area only from matching, verified model takes."""
import argparse
from pathlib import Path
import json
import hashlib
import os


def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def link(root,old,new,name):
    dst=root/'bakes'/new/name
    dst.mkdir(parents=True,exist_ok=True)
    rows=json.loads((root/'masters'/new/name/'manifest.json').read_text())['entries']
    found=[]
    for idx in (root/'bakes'/old/name).glob('*.json'):
        rec=json.loads(idx.read_text())
        key=rec['key']
        if key not in rows or rows[key]['revision']!=rec['revision']:continue
        file=idx.parent/rec['atlas']['file']
        if file.parent!=idx.parent or sha(file)!=rec['atlas']['sha256']:
            raise ValueError('Corrupt prior raster')
        if rec['actor']!=name:raise ValueError('Actor mismatch')
        for src in (file,idx):
            dest=dst/src.name
            if dest.exists():continue
            if src==idx and rec.get('clock')!=rows[key]['clock']:
                # Same raster, newly authored playback transitions. Never
                # rewrite a JSON hardlink in the previous stage.
                rec['clock']=rows[key]['clock']
                dest.write_text(json.dumps(rec,sort_keys=True,separators=(',',':'))+'\n')
            else:
                os.link(src,dest)
        found.append(key)
    print(name,'seeded',len(found),'of',sum(r['mode']=='new review' for r in rows.values()),flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('old')
    p.add_argument('new')
    p.add_argument('actors',nargs='+')
    a=p.parse_args()
    for actor in a.actors:link(a.root,a.old,a.new,actor)
