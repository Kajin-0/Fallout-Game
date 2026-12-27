"""Consume the reviewed block boundaries and source digests once.

Emission is by unique source byte digest. Repeated exposures stay at their
original indices. An identical strip is never interpreted as another action.
"""
import argparse,collections,csv,hashlib,io,json,zipfile
from pathlib import Path
from PIL import Image
def digest(blob):
    return hashlib.sha256(blob).hexdigest()
def read(path):
    with path.open(newline='') as f:return list(csv.DictReader(f))
def export(archive,prior,dest):
    dest.mkdir(parents=True,exist_ok=True)
    rows=read(prior/'engineering/SOURCE_MAP.csv')
    grids=json.loads((prior/'reference/old/grids.json').read_bytes())
    assert len(rows)==163 and len(grids)==45 and len(grids['142'])==126 and len(grids['133'])==116
    entries,blocks,seen,owners={},{},{},{}
    with zipfile.ZipFile(archive) as z:
        assert {r['member'] for r in rows}=={r.filename for r in z.infolist() if not r.is_dir()}
        for row in rows:
            i=row['id']
            file=z.getinfo(row['member'])
            assert file.file_size==int(row['bytes']) and file.file_size<=100_000_000
            owner=owners.setdefault(row['sha256'],i)
            entries[i]={k:row[k] for k in ('actor','action','kind','alias','sha256','size')}
            entries[i]['owner']=owner
            if i not in grids:continue
            raw=z.read(file)
            assert digest(raw)==row['sha256']
            if owner!=i:
                assert [r['sha256_80'] for r in grids[owner]]==[r['sha256_80'] for r in grids[i]]
                continue
            sheet=Image.open(io.BytesIO(raw))
            assert sheet.mode=='P' and list(sheet.size)==json.loads(row['size'])
            sheet.load()
            for j,r in enumerate(grids[i]):
                code=f'{i}-{j}'
                crop=sheet.crop(r['box'])
                assert crop.size==tuple(r['size'])
                group=seen.setdefault(digest(json.dumps(r['sha256_80']).encode()),code)
                target=dest/(code+'.png')
                if not target.is_file():crop.save(target)
                item={k:r[k] for k in ('box','size','label','rows','cols','kind','blank','exact_repeat','boundary_contact')}
                blocks[code]=dict(**item,source=i,index=j,cell_group=group,sha256=digest(target.read_bytes()))
            sheet.close()
    result=dict(sources=entries,blocks=blocks,index_files={p.name:digest(p.read_bytes()) for p in [
                prior/'reference/old/grids.json',prior/'engineering/SOURCE_MAP.csv',
                prior/'reference/aliases.json',prior/'engineering/ACTION_MATRIX.csv']})
    (dest/'blocks.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
    print(len(rows),'entries',len(grids),'historical sheets',len(blocks),'blocks from unique files',
          len(seen),'cell sequences',sum(len(b['exact_repeat']) for b in blocks.values()),'held or repeated cells')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    for n in ['archive','prior','dest']:p.add_argument(n,type=Path)
    a=p.parse_args()
    export(a.archive,a.prior,a.dest)
