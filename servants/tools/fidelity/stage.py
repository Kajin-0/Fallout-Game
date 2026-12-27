"""Compose a new, isolated F04 input view with hash-checked private plates."""
import argparse
import json
from pathlib import Path
import re
import shutil
import sys
from PIL import Image
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'animation'))
from pack_view import assemble,sha

BLADE=('Equip','Unequip','Walk','Thrust','Dodge')


def cell(r,size):
    x,y,w,h=r['rect']
    if min(w,h,r['ppm'])<=0 or min(x,y)<4 or x+w+4>size[0] or y+h+4>size[1]:
        raise ValueError('Invalid cell')
    return [x,y,w,h,*r['origin'],r['ppm']]


def register(folder,out,actor,keys):
    files={};bank={}
    for key in keys:
        path=folder/actor/(key.replace('/','-')+'.json')
        r=json.loads(path.read_text())
        if r['partial'] or r['actor']!=actor or r['key']!=key or r['head_local']>1e-8 or r['head_raster']>1e-5:
            raise ValueError('Invalid take '+key)
        if key.startswith('knife/') and r['prop']!='ripper':raise ValueError('Different implement')
        plate=r['atlas'];src=path.with_name(plate['file'])
        if not re.fullmatch('[A-Za-z0-9_-]+[.]webp',src.name) or sha(src)!=plate['sha256']:
            raise ValueError('Invalid plate')
        with Image.open(src) as im:
            assert list(im.size)==plate['size'] and im.mode=='RGBA'
        rel=Path('art/takes')/actor/src.name
        dst=out/rel;dst.parent.mkdir(exist_ok=True,parents=True)
        dst.symlink_to(src.resolve())
        files[str(rel)]={'sha256':sha(dst),'receipt':sha(path),'revision':r['revision']}
        rows=r['frames']
        assert all(len(row)==6 for row in rows)
        frames=[[[cell(c,plate['size']),cell(c['shadow'],plate['size'])] for c in row] for row in rows]
        ms=r['clock']['ms']
        assert len(ms)==len(rows) and all(m>0 for m in ms)
        hit=next((int(i) for i,v in r['clock']['events'].items() if v=='impact'),None)
        if key=='knife/Thrust':assert 0<hit<len(frames)
        bank[key]=dict(src=str(rel),size=plate['size'],frames=frames,ms=ms,hit=hit)
    return bank,files


def stage(dest,combat,folder,actors):
    source=Path('servants').resolve()
    out=dest/'servants'
    if dest.exists():raise FileExistsError(dest)
    if dest.is_relative_to(source.parent):raise ValueError('Keep generated work outside Git')
    result=assemble(source,out,[combat])
    # The view created by assemble has a single temporary engine link.
    # Replace that link with an isolated directory before any injection.
    assert (out/'engine').is_symlink() and (out/'engine').resolve()==source/'engine'
    (out/'engine').unlink()
    (out/'engine').mkdir()
    for src in (source/'engine').iterdir():
        if src.name!='male.js':(out/'engine'/src.name).symlink_to(src)
    (out/'mapper').symlink_to(source/'mapper')
    result['takes']={};bank={}
    for name in actors:
        if name not in ('Vault','Combat','Metal','Leather','Jacket'):raise ValueError(name)
        bank[name],files=register(folder,out,name,['knife/'+k for k in BLADE])
        result['takes'].update(files)
    data=json.dumps(bank,separators=(',',':'),allow_nan=False)
    code=(source/'engine/male.js').read_text()+'\n'+(HERE/'player.js').read_text()
    (out/'engine/male.js').write_text(code+'\nwindow.actorTakes=registeredTakes('+data+');\n')
    result['runtime']=sha(out/'engine/male.js')
    result['actors']=actors
    (dest/'build.json').write_text(json.dumps(result,indent=1)+'\n')
    print(len(actors),'blade registrations',len(result['takes']),'additional pages',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('dest','combat','folder'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+')
    a=p.parse_args()
    stage(a.dest.resolve(),a.combat.resolve(),a.folder.resolve(),a.actors)
