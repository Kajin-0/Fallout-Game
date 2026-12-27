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


def extend(dest,*,floors,ends=None,actors=(),workwear=None,blast=None,trail=None,adult=None,caravan=None,stance=None,lair=None,shell=None,chunk=None):
    dest=Path(dest).resolve()
    record=json.loads((dest/'build.json').read_bytes())
    assert 'coverage' not in record
    root=dest/'servants'
    runtime=root/'engine/male.js'
    assert runtime.resolve()==runtime and digest(runtime)==record['runtime']
    tables=dict(floors=read_floors(root,record,floors))
    if ends:tables['endings']=read_ends(root,record,ends,actors)
    if workwear:tables['city']=read_workwear(root,record,*workwear)
    if stance:
        assert workwear
        from stage import cell
        from reference_lock import COSTUME
        src=stance/'Workwear/free-Survey.json'
        data=json.loads(src.read_bytes())
        assert data['guard']['actor']=='VaultFemale' and data['albedo']==COSTUME
        assert data['key']=='free/Survey' and data['reference']=='133-0' and not data['partial']
        assert len(data['frames'])==18 and data['sampled']==list(range(18))
        assert data['minimum']>=-.005 and data['head_local']<1e-10 and data['head_raster']<5e-7
        assert all(x['links_mm']<.01 and sum(x['crossings'].values())==0 and
                   max(x['drift_mm'].values())<5 for x in data['samples'])
        spec=link(root,record,src,dict(data,actor='VaultFemale'))
        rows=[[[cell(item,spec['size'])[:6] for item in [c,c['shadow']]] for c in row] for row in data['frames']]
        assert all(len(row)==6 for row in rows)
        tables['city']['Vault13Female']['Survey']=dict(**spec,frames=rows)
    if caravan:
        assert workwear
        family=read_ends(root,record,caravan,['Workwear'])
        tables.setdefault('endings',{})['Vault13Female']=family['Workwear']
    if shell:
        tables.setdefault('endings',{}).update(read_ends(root,record,shell,['T51b'],['Explode']))
    if chunk:
        assert caravan
        tables['endings']['Vault13Female'].update(read_ends(root,record,chunk,['Workwear'],['Chunk'])['Workwear'])
    if adult:
        from stage import cell
        path=adult/'Radscorpion/body-Back.json'
        roll=json.loads(path.read_bytes())
        assert roll['actor']=='Radscorpion' and roll['key']=='body/Back'
        assert roll['accepted']==digest(root/'art/rad-adult.webp')
        assert roll['head_local']<5e-7 and roll['retain']==['NE','NW']
        assert len(roll['frames'])==8 and all(len(r)==6 for r in roll['frames'])
        assert roll['clock']['ms']==[50]*8 and roll['clock']['prone']==[40]*8
        spec=link(root,record,path,roll)
        rows=[[cell(c,spec['size'])[:6] for c in row] for row in roll['frames']]
        tables['roll']=dict(**spec,frames=rows)
    if lair:
        from stage import cell
        ground={}
        for name,ppm,sheet,count in (('Dog',160,'104-17',1),('Rat',154,'120-12',4)):
            src=lair/name/'lair.json'
            item=json.loads(src.read_bytes())
            assert item['actor']==name and item['sheet']==sheet and item['floor_only']
            assert len(item['frames'])==count and item['ppm']==ppm
            assert item['span']==(None if name=='Dog' else [.32,.72])
            for path,sha in item['guard'].items():
                assert (root/path).resolve().name==Path(path).name and digest(root/path)==sha
            spec=link(root,record,src,item)
            rows=[[cell(c,spec['size'])[:6] for c in row] for row in item['frames']]
            assert all(len(row)==6 and all(p['ppm']==ppm for p in row) for row in item['frames'])
            ground[name]=dict(**spec,ppm=ppm,frames=rows)
        tables['lair']=ground
    if trail:
        from response_pack import pack
        page,info=pack(trail,root,'Dog',dict(Dodge=6,Hit=6,Hit2=6),trail=True)
        record['takes'][page['src']]=info
        tables['trail']=page
    if blast:
        from stage import cell
        path=blast/'Effects/Impact.json'
        effect=json.loads(path.read_bytes())
        assert effect['actor']=='Effects' and effect['key']=='Impact' and len(effect['frames'])==8
        assert effect['clock']['ms']==[48]*8
        spec=link(root,record,path,effect)
        tables['impact']=dict(**spec,frames=[cell(c,spec['size']) for c in effect['frames']])
    adapter=HERE/'field.js'
    with runtime.open('a') as stream:
        stream.write('\n'+adapter.read_text()+'\nwindow.fieldMotion=fieldClips(')
        stream.write(json.dumps(tables,separators=(',',':'),allow_nan=False)+');\n')
    record['coverage']=dict(register=digest(Path(__file__)),adapter=digest(adapter),
                            groups={k:list(v) for k,v in tables.items()})
    record['runtime']=digest(runtime)
    (dest/'build.json').write_text(json.dumps(record,indent=1)+'\n')


def read_ends(root,record,folder,actors,allow=None):
    from stage import cell
    output={}
    for actor in actors:
        assert actor in ('Combat','Leather','Jacket','Metal','Peasant','Workwear','T51b')
        clips=output[actor]={}
        counts={'Ripped':{'Peasant':23,'Workwear':21}.get(actor,22),'Explode':17,'Chunk':22}
        for key in allow or ['Ripped','Explode']:
            n=counts[key]
            path=folder/actor/('body-'+key+'.json')
            data=json.loads(path.read_bytes())
            assert data['actor']==actor and data['key']=='body/'+key and not data['partial']
            assert data['clock']['ms']==[95]*n and data['keys']==list(range(n))
            assert len(data['frames'])==n and data['minimum']>=-.005
            assert data['head_local']<1e-10 and data['head_raster']<6e-7
            assert all(a['local']<1e-10 and a['raster']<6e-7 for a in data['samples'])
            assert all(len(r)==6 for r in data['frames'])
            if actor=='T51b':
                assert key=='Explode' and data['controls']['sheet']==143 and data['controls']['block']==17
                assert data['verification']['texture']=='45d77d9adf253e042d6cef0e3f9269c9c5325b7a083ea33fafddb18ee7aea6af'
            if actor=='Workwear':
                from reference_lock import COSTUME
                assert data['verification']['albedo']==COSTUME
                assert data['controls']['sheet']==133 and data['controls']['block']=={'Chunk':14,'Ripped':15,'Explode':18}[key]
                assert all(c['ppm']==153 and c['shadow']['ppm']==76.5 for row in data['frames'] for c in row)
                data=dict(data,actor='VaultFemale')
            spec=link(root,record,path,data)
            rows=[[[cell(c,spec['size']),cell(c['shadow'],spec['size'])] for c in row] for row in data['frames']]
            clips[key]=dict(**spec,ending=True,frames=rows)
    return output


def read_workwear(root,record,folder,match):
    """Only the registered deployed costume is eligible for the city."""
    from stage import cell
    from reference_lock import COSTUME
    seal=json.loads(match.read_bytes())
    assert seal['texture']==COSTUME and seal['sheet']==digest(root/'art/city/Vault13Female.webp')
    assert seal['table']==digest(root/'engine/city-data.js') and len(seal['views'])==102
    assert min(a['mask_iou'] for a in seal['views'])>=.985 and max(a['rgb_mae'] for a in seal['views'])<=2
    table={}
    for key,n in [('Back',11),('Forward',7),('RiseBack',16),('RiseChest',10)]:
        path=folder/'Workwear'/('body-'+key+'.json')
        data=json.loads(path.read_bytes())
        assert data['actor']=='Workwear' and data['key']=='body/'+key and data['albedo']==COSTUME
        assert data['head_local']<1e-10 and data['head_raster']<5e-7 and data['minimum']>=-.005
        assert len(data['frames'])==n and not data['partial'] and all(len(row)==6 for row in data['frames'])
        assert all(v['links_m']<1e-6 and v['border']<1e-10 for v in data['samples'])
        spec=link(root,record,path,dict(data,actor='VaultFemale'))
        def pair(c):
            assert c['ppm']==153 and c['shadow']['ppm']==76.5
            return [cell(item,spec['size'])[:6] for item in [c,c['shadow']]]
        table[key]=dict(**spec,frames=[[pair(c) for c in row] for row in data['frames']])
    return {'Vault13Female':table}
