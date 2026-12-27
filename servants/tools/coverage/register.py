"""Add only explicitly requested, verified A03 overlays to a fresh staged view."""
from pathlib import Path
from hashlib import sha256
import json,re
from PIL import Image

HERE=Path(__file__).resolve().parent

def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def link(root,record,path,page):
    """Use the existing portable and embedded take transport."""
    src=path.with_name(page['atlas']['file'])
    name=page['actor']
    if not re.fullmatch(r'[A-Za-z0-9]+',name) or not re.fullmatch(r'[A-Za-z0-9_-]+[.]webp',src.name):
        raise ValueError('Unsafe overlay name')
    image=page['atlas']
    assert digest(src)==image['sha256'] and src.stat().st_size==image['bytes']
    with Image.open(src) as im:
        assert list(im.size)==image['size'] and im.mode=='RGBA'
    rel='art/takes/'+name+'/'+src.name
    target=root/rel
    assert root in target.parent.resolve().parents
    target.parent.mkdir(parents=True,exist_ok=True)
    target.symlink_to(src.resolve())
    record['takes'][rel]={'sha256':image['sha256'],'receipt':digest(path),'revision':page['revision']}
    return dict(src=rel,size=image['size'])


def read_floors(root,record,folder):
    # The four authored floor samples retain their original orthographic
    # pivot. Check the last sample against the actual staged game asset.
    from banks_io import Runtime
    from stage import cell
    game=Runtime(root)
    table={}
    for side,stain in [('Back','wound'),('Chest','body/Pool:0')]:
        path=folder/'Vault'/('body-Bleed'+side+'.json')
        data=json.loads(path.read_bytes())
        assert data['floor_only'] and data['ground']==stain and data['key']=='body/Bleed'+side
        assert len(data['frames'])==4 and all(len(row)==6 for row in data['frames'])
        spec=link(root,record,path,data)
        rows=[[cell(r,spec['size']) for r in row] for row in data['frames']]
        with Image.open(root/spec['src']) as im:
            for d,col in enumerate(zip(*rows,strict=True)):
                u,v,w,h,ox,oy=game.humanGround[stain][d]
                source=game.page(game.humanSheets[-2]).crop((u,v,u+w,v+h))
                previous=None
                for x,y,r,s,dx,dy,ppm in col:
                    assert (r,s,dx,dy,ppm)==(w,h,ox,oy,127.5)
                    layer=im.crop((x,y,x+w,y+h))
                    alpha=layer.getchannel('A').tobytes()
                    if previous:assert all(a>=b for a,b in zip(alpha,previous))
                    previous=alpha
                assert layer.tobytes()==source.tobytes()
        table[stain]=dict(**spec,frames=rows)
    return table


def extend(dest,*,floors,ends=None,actors=()):
    dest=Path(dest).resolve()
    record=json.loads((dest/'build.json').read_bytes())
    assert 'coverage' not in record
    root=dest/'servants'
    runtime=root/'engine/male.js'
    assert runtime.resolve()==runtime and digest(runtime)==record['runtime']
    tables=dict(floors=read_floors(root,record,floors))
    if ends:tables['endings']=read_ends(root,record,ends,actors)
    adapter=HERE/'field.js'
    with runtime.open('a') as stream:
        stream.write('\n'+adapter.read_text()+'\nwindow.fieldMotion=fieldClips(')
        stream.write(json.dumps(tables,separators=(',',':'),allow_nan=False)+');\n')
    record['coverage']=dict(register=digest(Path(__file__)),adapter=digest(adapter),
                            groups={k:list(v) for k,v in tables.items()})
    record['runtime']=digest(runtime)
    (dest/'build.json').write_text(json.dumps(record,indent=1)+'\n')


def read_ends(root,record,folder,actors):
    from stage import cell
    output={}
    for actor in actors:
        assert actor in ('Combat','Leather','Jacket','Metal','Peasant')
        clips=output[actor]={}
        for key,n in [('Ripped',23 if actor=='Peasant' else 22),('Explode',17)]:
            path=folder/actor/('body-'+key+'.json')
            data=json.loads(path.read_bytes())
            assert data['actor']==actor and data['key']=='body/'+key and not data['partial']
            assert data['clock']['ms']==[95]*n and data['keys']==list(range(n))
            assert len(data['frames'])==n and data['minimum']>=-.005
            assert data['head_local']<1e-10 and data['head_raster']<6e-7
            assert all(a['local']<1e-10 and a['raster']<6e-7 for a in data['samples'])
            assert all(len(r)==6 for r in data['frames'])
            spec=link(root,record,path,data)
            rows=[[[cell(c,spec['size']),cell(c['shadow'],spec['size'])] for c in row] for row in data['frames']]
            clips[key]=dict(**spec,frames=rows)
    return output
