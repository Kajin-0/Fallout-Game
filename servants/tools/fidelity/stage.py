"""Compose a new, isolated F04 input view with hash-checked private plates."""
import argparse
import json
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from motion_registry import active
from stage_guard import retire_link, writable
import re
import shutil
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
        if not active(key): raise ValueError('Unsupported motion '+key)
        path=folder/actor/(key.replace('/','-')+'.json')
        r=json.loads(path.read_text())
        if r['partial'] or r['actor']!=actor or r['key']!=key or r['head_local']>1e-8 or r['head_raster']>1e-5:
            raise ValueError('Invalid take '+key)
        if key.split('/')[0] not in ('free','pistol','smg10','spear','knife','huntingRifle','heavy','minigun','rocketLauncher'):
            raise ValueError('Unexpected held class')
        if r['prop']!=key.split('/')[0]:raise ValueError('Mixed equipment classes')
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
        def sample(c):
            views=[cell(c,plate['size']),cell(c['shadow'],plate['size'])]
            if 'light' in c:
                views.extend((cell(c['light'],plate['size']),c['joints']['muzzle']))
            if key=='heavy/Flame' and 'light' in c:
                views.append(c['joints']['grip'])
                if 'near' in c:
                    if len(c['near'])!=3:raise ValueError('Invalid smoke volumes')
                    views.append([cell(tile,plate['size']) for tile in c['near']])
            if key=='rocketLauncher/Launch' and 'light' not in c:
                views.extend((None,c['joints']['muzzle']))
            return views
        frames=[[sample(c) for c in row] for row in rows]
        if key in ('pistol/Fire','smg10/Snap','smg10/SnapHigh'):
            if len(frames)!=5 or any((len(cell)==4)!=(i==1) for i,row in enumerate(frames) for cell in row):
                raise ValueError('Expected five exposures with a single registered flash')
        if key=='heavy/Flame' and (len(frames)!=4 or frames[0]!=frames[2]):
            raise ValueError('Source repeat 94/2 must match 94/0')
        if key=='minigun/Burst':
            if len(frames)!=12 or any((len(c)==4)!=(i%2==0) for i,row in enumerate(frames) for c in row):
                raise ValueError('Missing rotary exposure')
        if key in ('heavy/Flame','heavy/Single','heavy/Burst'):
            marks={'heavy/Flame':(0,1,2),'heavy/Single':(0,),'heavy/Burst':(0,2,4)}[key]
            if any((len(c)>2)!=(i in marks) for i,row in enumerate(frames) for c in row):
                raise ValueError('Incorrect emission timing')
        if key in ('huntingRifle/Fire','huntingRifle/FireHigh'):
            if any((len(c)>2)!=(i in (0,2,4)) for i,row in enumerate(frames) for c in row):
                raise ValueError('Missing grouped rifle emission')
        if key=='rocketLauncher/Launch':
            if len(frames)!=7 or any(not cell[2] for cell in frames[1]):
                raise ValueError('Missing launch exposure')
        ms=r['clock']['ms']
        assert len(ms)==len(rows) and all(m>0 for m in ms)
        hit=next((int(i) for i,v in r['clock']['events'].items() if v=='impact'),None)
        if key=='knife/Thrust':assert 0<hit<len(frames)
        if key in ('spear/Thrust','spear/Near','spear/Low'):
            if ms!=[100]*9 or r['clock']['events']!={'3':'contact'}:
                raise ValueError('Unexpected spear clock')
            if not all(c['joints'].get('tip') for row in rows for c in row):
                raise ValueError('Missing spear tip')
        bank[key]=dict(src=str(rel),size=plate['size'],frames=frames,ms=ms,hit=hit)
        if key=='heavy/Flame' and r['verification'].get('equipment'):
            # The new forward pipe adds 120 mm after the sight.
            bank[key]['ventLength']=1.197
        if key in ('spear/Cast','rocketLauncher/Launch'):
            expected=15 if key=='spear/Cast' else 7
            if len(frames)!=expected or len(r.get('projectile',[]))!=6:raise ValueError('Missing release')
            bank[key]['flight']=[[cell(item,plate['size']),item['tip_m']] for item in r['projectile']]
    return bank,files


def stage(dest,combat,folder,actors,extras,styles=None,animals=None,workwear=None,*,private=None):
    writable(dest)
    source=Path('servants').resolve()
    out=dest/'servants'
    if dest.exists():raise FileExistsError(dest)
    if dest.is_relative_to(source.parent):raise ValueError('Keep generated work outside Git')
    result=assemble(source,out,[combat])
    # The view created by assemble has a single temporary engine link.
    # Replace that link with an isolated directory before any injection.
    assert (out/'engine').is_symlink() and (out/'engine').resolve()==source/'engine'
    retire_link(out, out/'engine')
    (out/'engine').mkdir()
    for src in (source/'engine').iterdir():
        if src.name=='male.js' or (styles and src.name=='identity-data.js'):continue
        if src.name=='modules.js' and private:
            from hashlib import sha256
            cues,proof=private
            data=src.read_bytes()
            if sha256(cues).hexdigest()!=proof['tables'] or b'window.LAST_DRAW_BAKED_SFX = ' in data:
                raise ValueError('Invalid or repeated private sound bank')
            (out/'engine'/src.name).write_bytes(cues+data)
            result['sfx']=proof
        elif src.name in ('modules.js','core.js','world_scroll.js','dog.js','rat.js','city.js'):
            # Pin changed engine code for repeatable paired controls.
            shutil.copyfile(src,out/'engine'/src.name)
        else:
            (out/'engine'/src.name).symlink_to(src)
    (out/'mapper').symlink_to(source/'mapper')
    result['takes']={};bank={}
    for name in actors:
        if name not in ('Vault','Combat','Metal','Leather','Jacket'):raise ValueError(name)
        bank[name],files=register(folder,out,name,['knife/'+k for k in BLADE])
        result['takes'].update(files)
    for src,keys,names in extras:
        for name in names.split(','):
            if name not in ('Vault','Combat','Metal','Leather','Jacket','T51b','Peasant'):raise ValueError(name)
            group=keys.split(',')
            if not all(re.fullmatch('[a-zA-Z0-9]+/[a-zA-Z0-9]+',key) for key in group):
                raise ValueError('Invalid action path')
            target=bank.setdefault(name,{})
            if set(target).intersection(group):raise ValueError('Duplicate assignment')
            extra,files=register(Path(src).resolve(),out,name,group)
            if name=='Peasant':
                for key in group:
                    expected={'huntingRifle/Draw':10,'huntingRifle/Unequip':10,'huntingRifle/Lower':6,
                              'free/Punch':11,'free/Survey':12,'free/React':12,'free/Dodge':7,'huntingRifle/React':12,'huntingRifle/Dodge':8}
                    frames=extra[key]['frames']
                    if expected.get(key)!=len(frames) or any(c[0][6]!=127.5 for row in frames for c in row):
                        raise ValueError('Unexpected civilian strip')
            if name=='T51b':
                for key in group:
                    frames=extra[key]['frames']
                    expected={'huntingRifle/React':4,'huntingRifle/Dodge':8,'free/Throw':12,'free/Survey':12,
                              'huntingRifle/Draw':10,'huntingRifle/Lower':5,'smg10/Lower':3,
                              'huntingRifle/Unequip':9,'pistol/Unequip':11,'pistol/Dodge':8,
                              'smg10/Unequip':6,'smg10/Dodge':8,'smg10/Inspect':16,
                              'pistol/Fire':5,'smg10/Snap':5,'smg10/SnapHigh':5,
                              'spear/Unequip':10,'spear/Dodge':11,'spear/Idle':12,'spear/Cast':15}
                    if key in ('smg10/Snap','smg10/SnapHigh'):
                        if not {'smg10/Snap','smg10/SnapHigh'}<=extra.keys():
                            raise ValueError('Incomplete powered single shot')
                    # The powered rig has its own bind, clock source and
                    # plate scale. Accept each heavy family as a unit.
                    family=key.split('/')[0]
                    counts={
                        'knife':dict(Walk=8,Equip=5,Unequip=5,Dodge=9,Thrust=11),
                        'minigun':dict(Idle=9,Walk=8,Equip=7,Unequip=7,Dodge=7,Raise=4,Lower=4,Burst=12),
                        'heavy':dict(Idle=11,Walk=8,Equip=12,Unequip=12,Dodge=9,Raise=5,Lower=6,Single=4,Burst=7,Flame=4),
                        'rocketLauncher':dict(Idle=10,Walk=8,Equip=11,Unequip=11,Dodge=8,Raise=5,Lower=6,Launch=7)}
                    if key in ('free/Hit1','free/Hit2'):
                        if not {'free/Hit1','free/Hit2'}<=extra.keys():
                            raise ValueError('Incomplete powered recoil')
                        expected[key]=6
                    elif key.endswith('/Reel') and family in (
                             'minigun','rocketLauncher','heavy','knife','pistol','smg10','huntingRifle','spear'):
                        expected[key]=10
                    elif family in counts:
                        strips={family+'/'+action:n for action,n in counts[family].items()}
                        if not strips.keys()<=extra.keys():raise ValueError('Incomplete plated family')
                        expected.update(strips)
                    if len(frames)!=expected.get(key) or any(c[0][6]!=123 for row in frames for c in row):
                        raise ValueError('Incorrect plated scale or reaction')
            target.update(extra)
            result['takes'].update(files)
    for name,actions in bank.items():
        for family,n in [('huntingRifle',6 if name in ('Vault','Peasant') else 5),
                         ('smg10',4 if name=='Vault' else 2 if name in ('Metal','Leather') else 3)]:
            returning=actions.get(family+'/Lower')
            if returning and len(returning['frames'])!=n:
                raise ValueError('Return count differs from actor strip')
        for family,rest in (('minigun','Idle'),('heavy','Idle'),('knife','Thrust'),('rocketLauncher','Idle')):
            if family+'/Reel' in actions and family+'/'+rest not in actions:
                raise ValueError('Reaction without an approved equipped return')
        if 'huntingRifle/RaiseHigh' in actions:
            native={'Idle':15,'Walk':8,'Equip':6,'Raise':5,'RaiseHigh':5,
                    'Fire':8,'FireHigh':8,**{'Stop'+str(i):4 for i in range(8)}}
            for k,n in native.items():
                if name!='Vault' or len(actions['huntingRifle/'+k]['frames'])!=n:
                    raise ValueError('Incomplete held rifle')
    if styles:
        from style_index import extend
        result['styles']=extend(source,out,{k:v for k,v in bank.items() if k!='T51b'},*styles)
    from native_rifle import install
    install(source,out,bank,result,dest.parent/'.native')
    data=json.dumps(bank,separators=(',',':'),allow_nan=False)
    code=(source/'engine/male.js').read_text()+'\n'+(HERE/'player.js').read_text()
    code+='\nwindow.actorTakes=registeredTakes('+data+','+json.dumps(bool(styles))+');\n'
    if workwear and not animals:raise ValueError('Specify the complete response set')
    if animals:
        import response_pack
        plates=response_pack.register(animals,out,result['takes'],workwear)
        code+=(HERE/'responses.js').read_text()+'\nwindow.poseResponses=registeredResponses('
        code+=json.dumps(plates,separators=(',',':'))+');\n'
    (out/'engine/male.js').write_text(code)
    result['runtime']=sha(out/'engine/male.js')
    result['actors']={name:sorted(actions) for name,actions in bank.items()}
    (dest/'build.json').write_text(json.dumps(result,indent=1)+'\n')
    print(len(bank),'actor registrations',len(result['takes']),'additional pages',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('dest','combat','folder'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='*')
    p.add_argument('--add',nargs=3,action='append',default=[],metavar=('ROOT','KEYS','ACTORS'))
    p.add_argument('--workwear',type=Path)
    p.add_argument('--animals',type=Path)
    p.add_argument('--styles',type=Path,nargs=2,metavar=('CACHE','VIEWS'))
    a=p.parse_args()
    stage(a.dest.resolve(),a.combat.resolve(),a.folder.resolve(),a.actors,a.add,a.styles,a.animals,a.workwear)
