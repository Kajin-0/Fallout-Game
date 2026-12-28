"""Add reviewed death strips to an isolated private build.

The same table drives the resolver, contact drawing and permanent corpse.
Each actor owns its own plate. No gallery data or raw reference enters play.
"""
from pathlib import Path
from hashlib import sha256
import json
import math
import re
from PIL import Image

SUITS=('Vault','Combat','Metal','Leather','Jacket','Peasant')
CITY={'Workwear':'Vault13Female','Primitive':'PrimitiveMale',
      'LongHair':'LongHairJacket','PrimitiveFemale':'PrimitiveFemale'}
ELEMENTS=('Chopped','Crispyfall','ElectricFall','Burnout','ElectricAsh','Meltdown')
COMBAT=('Chunk','Explode','Ripped')
HEADINGS='NE E SE SW W NW'.split()


def source(prior, old, actor, name):
    if actor in ('Workwear','VaultFemale'):
        tag='fv02' if name in ('Chopped','Chest','Chunk') else (
            'fv01' if name in ('Ripped','Explode') else
            'residue42' if name=='Meltdown' else 'nativeheat39')
    elif name=='Chopped':
        if actor=='Vault':
            return old/'bakes/endings-v1/Vault/body-Chopped.json'
        tag='chop01'
    else:
        tag='heat01' if actor=='Vault' or name=='Meltdown' else 'heat38'
    return prior/'bakes'/tag/actor/('body-'+name+'.json')


def tile(record,size):
    x,y,w,h=record['rect']
    ox,oy=record['origin']
    ppm=record['ppm']
    if (not all(map(math.isfinite,(x,y,w,h,ox,oy,ppm))) or min(w,h,ppm)<=0 or
            min(x,y)<4 or x+w+4>size[0] or y+h+4>size[1]):
        raise ValueError('Invalid atlas cell')
    return [x,y,w,h,ox,oy,ppm]


class Install:
    def __init__(self, path, data):
        self.path=path.resolve()
        self.data=data
        self.changes=[]

    def plate(self, actor, key, path, ending=False):
        entry=json.loads(path.read_bytes())
        if (entry.get('partial') or entry['actor']!=actor or entry['key']!=key or
                not 0<=entry['head_local']<1e-10 or not 0<=entry['head_raster']<6e-7 or
                entry['minimum']<-.005):
            raise ValueError('Unverified registration '+actor+' '+key)
        frames=entry['frames']
        if not frames or any([c['view'] for c in row]!=HEADINGS for row in frames):
            raise ValueError('Incomplete or re-ordered directions')
        if actor in CITY:
            guard=entry.get('guard') or entry['verification']['geometry']
            if actor!='Workwear':
                accepted=self.path/'art/city'/(CITY[actor]+'.webp')
                if guard['display']['accepted']!=sha256(accepted.read_bytes()).hexdigest():
                    raise ValueError('Incompatible city proxy')
            elif entry.get('albedo',entry.get('verification',{}).get('albedo'))!=(
                    'cc63d8fe920c8d9440ef211b9b558b253eb86c4da434c9b597eee4c36b3454ff'):
                raise ValueError('Wrong deployed workwear')
            if not all(c['ppm']==153 and c['shadow']['ppm']==76.5 for row in frames for c in row):
                raise ValueError('Unexpected city projection')
        page=entry['atlas']
        if not re.fullmatch(r'[A-Za-z0-9_-]+[.]webp',page['file']):
            raise ValueError('Invalid page name')
        src=path.with_name(page['file']).resolve()
        if src.stat().st_size!=page['bytes'] or sha256(src.read_bytes()).hexdigest()!=page['sha256']:
            raise ValueError('Incorrect page '+actor+' '+key)
        size=page['size']
        with Image.open(src) as im:
            if im.mode!='RGBA' or list(im.size)!=size:
                raise ValueError('Incorrect atlas dimensions')
        rows=[[[tile(c,size),tile(c['shadow'],size)] for c in row] for row in frames]
        rel=Path('art/takes')/actor/src.name
        dst=self.path/rel
        if self.path not in dst.parent.resolve().parents:
            raise ValueError('Cannot write through a linked directory')
        dst.parent.mkdir(parents=True,exist_ok=True)
        dst.symlink_to(src)
        self.changes.append(dict(actor=actor,key=key,skin=CITY.get(actor,actor),file=rel.as_posix(),
                                 sha256=page['sha256'],bytes=page['bytes'],bank=path.parent.parent.name,
                                 local=entry['head_local'],raster=entry['head_raster'],minimum=entry['minimum'],
                                 keys=len(rows),receipt=sha256(path.read_bytes()).hexdigest()))
        return dict(src=rel.as_posix(),size=size,frames=rows,ending=ending)

    def register(self, family,actor,name,path):
        bank=self.data.setdefault(family,{}).setdefault(CITY.get(actor,actor),{})
        if name in bank:
            raise ValueError('Refusing duplicate '+actor+' '+name)
        bank[name]=self.plate(actor,'body/'+name,path,family=='endings')


def attach(here,prior,out,data,*,cast=False):
    here,prior=Path(here),Path(prior)
    store=Install(out,data)
    for actor in (*SUITS,'Workwear'):
        for name in (*ELEMENTS, *(['Chest'] if actor=='Workwear' else [])):
            store.register('endings',actor,name,source(prior,prior.parent/'A01',actor,name))
    for actor in ('Primitive','LongHair','PrimitiveFemale'):
        for name in (*ELEMENTS,*COMBAT,'Chest','Back','Forward','RiseBack','RiseChest'):
            rise=name.startswith('Rise')
            bank='citybase' if rise else 'citydeath'
            path=here/'bakes'/bank/actor/('body-'+name+'.json')
            store.register('city' if rise or name in ('Back','Forward') else 'endings',
                           actor,name,path)
    # The rat keeps the native skeleton, texture and scale. Blocks
    # 120-6/8/11 are byte-identical, so they occupy one atlas.
    native=prior.parent/'A01/masters/native-v1/Rat/bind.json'
    rodent=json.loads(native.read_bytes())['source']
    albedo=prior.parent/'A01/masters/accepted/Rat.image'
    original=sha256(albedo.read_bytes()).hexdigest()
    # Reproduce the native camera's texture digest independently. This
    # is a read-only check of the renderer input, never a new albedo.
    with Image.open(albedo) as image:
        texture=image.convert('RGBA')
        texture.thumbnail((2048,2048),Image.Resampling.LANCZOS)
        expected=sha256(texture.tobytes()).hexdigest()
    lock=None
    for name in ('Chunk','Crispyfall','ElectricFall','ElectricAsh'):
        path=prior/'bakes/claw01/Rat'/('body-'+name+'.json')
        plate=json.loads(path.read_bytes())
        check=plate['verification']
        info=check['source']
        if (info['source']!=rodent or info['actor']!='Rat' or info['protected']!=95957 or
                check['texture']!=expected or
                not any(m['sha256']==original and m['color']=='sRGB' for m in info['textures'].values()) or
                (lock and info!=lock) or check['ppm']!=154 or
                any(c['ppm']!=154 or c['shadow']['ppm']!=77 for r in plate['frames'] for c in r)):
            raise ValueError('Unregistered native rat source or scale')
        lock=info
        store.register('endings','Rat',name,path)
    # Sheet 104 supplies endpoints only. Use the existing dog projection
    # and genuine head-protected A03 plates. Neither is a timed clip.
    bind=prior.parent/'A01/masters/native-v1/Dog/bind.json'
    witness=json.loads(bind.read_bytes())['source']
    fur=prior.parent/'A01/masters/accepted/Dog.image'
    source_hash=sha256(fur.read_bytes()).hexdigest()
    with Image.open(fur) as image:
        texture=image.convert('RGBA')
        texture.thumbnail((2048,2048),Image.Resampling.LANCZOS)
        digest=sha256(texture.tobytes()).hexdigest()
    dog=store.data['canine']={}
    proof=None
    for name,condition,block in [('RestBisected','Chopped',15),('RestRemains','Explode',16)]:
        path=prior/'bakes/canine01/Dog'/('body-'+name+'.json')
        entry=json.loads(path.read_bytes())
        info=entry['verification']['source']
        if (entry['controls']['sheet']!=104 or entry['controls']['block']!=block or
                entry['verification']['texture']!=digest or info['source']!=witness or
                info['actor']!='Dog' or info['protected']!=284341 or (proof and info!=proof) or
                not any(m['sha256']==source_hash and m['color']=='sRGB' for m in info['textures'].values()) or
                len(entry['frames'])!=1 or any(cell['ppm']!=160 or cell['shadow']['ppm']!=80
                                              for cell in entry['frames'][0])):
            raise ValueError('Unregistered canine endpoint')
        proof=info
        dog[condition]=store.plate('Dog','body/'+name,path)
    if cast:
        from wardrobe import register
        register(store,here,prior,CITY)
    return store.changes
