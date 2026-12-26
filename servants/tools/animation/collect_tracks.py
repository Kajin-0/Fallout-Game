"""Assemble verified, disjoint action sets for interchange and physical review."""
import argparse
import json
from pathlib import Path
from tracks import encode,file_hash,load_takes,write_takes,revision


def merge(masters,output,actor,stages):
    dest=output/actor
    if dest.resolve().is_relative_to((masters/'accepted').resolve()):
        raise ValueError('Refusing a source path')
    if dest.exists() and any(dest.iterdir()):
        raise FileExistsError(dest)
    takes={}
    paths={}
    faces=[]
    probes={}
    entries={}
    receipt=[]
    common=None
    for stage in stages:
        path=masters/stage/actor
        data={}
        for line in (path/'SHA256SUMS').read_text().splitlines():
            sha,filename=line.split('  ')
            if filename!=Path(filename).name or file_hash(path/filename)!=sha:
                raise ValueError('Changed input '+filename)
            if filename.endswith('.json'):
                data[filename[:-5]]=json.loads((path/filename).read_text())
        r=data['manifest']
        assert r['actor']==actor
        proof=r['face_gate'].copy()
        for k in ['max_local','max_raster']:proof.pop(k)
        key=[data['rest'],proof,r['schema']]
        if common is None:
            common=key
            joined=r.copy()
        elif key!=common:
            raise ValueError('Different rest, registration, surface or schema in '+stage)
        db=load_takes(path)
        if set(db)!=set(r['entries']) or set(db)&set(takes):
            raise ValueError('Overlapping actions or missing take in '+stage)
        for k,t in db.items():
            v=r['entries'][k]
            assert v['revision']==revision(t) and v['samples']==len(v['clock']['ms'])==len(t)
            entries[k]=dict(v,stage=stage)
        paths.update(data['paths'])
        faces.extend(data['faces'])
        probes.update(data['probes'])
        takes.update(db)
        receipt.append(dict(stage=stage,index=file_hash(path/'SHA256SUMS'),tracks=len(db),
                            keys=r['keys'],profile=r['profile']))
    joined['face_gate']=dict(common[1],max_local=max(p['local'] for p in faces),
                             max_raster=max(p['raster'] for p in faces))
    joined.update(entries=entries,components=receipt,
        actions=len({v['name'] for v in entries.values() if v['mode']!='sequence study'}),
        sequences=sum(v['mode']=='sequence study' for v in entries.values()),
        keys=sum(len(t) for t in takes.values()),verified=len(faces),
        extended=sum(v['mode']=='new review' for v in entries.values()),
        new_keys=sum(v['samples'] for v in entries.values() if v['mode']=='new review'))
    write_takes(dest,takes)
    for name,o in [('rest',common[0]),('manifest',joined),('paths',paths),('faces',faces),('probes',probes)]:
        (dest/(name+'.json')).write_text(encode(o)+'\n')
    (dest/'SHA256SUMS').write_text(''.join(f'{file_hash(p)}  {p.name}\n'
        for p in sorted(dest.iterdir()) if p.suffix in ('.json','.npz')))
    print(actor,len(entries),'tracks',joined['keys'],'keys',joined['actions'],'action groups')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('masters','output'):p.add_argument(name,type=Path)
    p.add_argument('actor')
    p.add_argument('stages',nargs='+')
    merge(**vars(p.parse_args()))
