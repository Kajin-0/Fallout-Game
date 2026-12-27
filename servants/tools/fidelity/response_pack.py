"""Pack independent, hash-checked body and ground layers into optional pages."""
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def pack(folder,out,actor,select,*,trail=False):
    if trail and (actor!='Dog' or select!=dict(Dodge=6,Hit=6,Hit2=6)):
        raise ValueError('Unverified trail registration')
    crew=actor=='VaultFemale'
    src=folder/actor
    receipt=src/'report.json'
    reg=json.loads(receipt.read_bytes())
    if (reg['actor']!=actor or reg['source']['actor']!=actor or
            reg['ppm']!={'Dog':160,'Rat':154,'VaultFemale':153}[actor] or reg['source']['protected']<=0):
        raise ValueError('Unexpected rig')
    if crew:
        prod=reg['production']
        origin=Path(__file__).resolve().parents[2]
        if (prod['sheet']!=digest(origin/'art/city/Vault13Female.webp') or
                prod['table']!=digest(origin/'engine/city-data.js') or
                len(prod['views'])!=102 or min(x['mask_iou'] for x in prod['views'])<.985):
            raise ValueError('Unmatched crew')
    rows={}
    parts=[]
    for key,n in select.items():
        seq=reg['clips'][key]
        if len(seq)!=n:raise ValueError('Missing frame')
        frames=rows[key]=[]
        for i,r in enumerate(seq):
            if (r['local']>1e-11 or r['raster']>5e-7 or r['border']>1e-10 or
                    r['floor']<-.005 or sum(r['crossings'].values()) or
                    len(r['views'])!=6 or r['links_mm']>.01 or
                    max(r['drift_mm'].values(),default=0)>.1):
                raise ValueError('Unsafe pose')
            if key!='Back' and len(r['drift_mm'])<(1 if crew else 2):raise ValueError('Unchecked stance')
            dirs=[]
            for d,pair in enumerate(r['views']):
                if len(pair)!=2:raise ValueError('Missing shadow')
                layers=[]
                for k,(name,w,h,ox,oy,check) in enumerate(pair):
                    if (name!=f'{key}-{i:02d}-{d}-{k}.png' or
                            digest(src/name)!=check or not 1<=w<=1000 or not 1<=h<=1000):
                        raise ValueError('Cell mismatch')
                    cell=[0,0,w,h,ox,oy]
                    parts.append((src/name,cell))
                    layers.append(cell)
                dirs.append(layers)
            frames.append(dirs)
    x=y=height=width=bottom=0
    for path,c in sorted(parts,key=lambda p:-p[1][3]):
        w,h=c[2:4]
        if x+w+8>(2048 if crew or trail else 1024):x=height=0;y=bottom
        c[:2]=[x+4,y+4]
        x+=w+8
        width=max(width,x)
        height=max(height,h+8)
        bottom=y+height
    if bottom>4096:raise ValueError('Page too tall')
    page=Image.new('RGBA',(width,bottom))
    for path,c in parts:
        with Image.open(path) as image:
            assert list(image.size)==c[2:4] and image.mode=='RGBA'
            page.paste(image,(c[0],c[1]))
    name=Path('art/takes')/actor/('Trail.webp' if trail else 'Responses.webp')
    dst=out/name
    dst.parent.mkdir(exist_ok=True,parents=True)
    if dst.exists() or dst.is_symlink():raise ValueError('Page collision')
    page.save(dst,lossless=True,method=3,exact=True)
    with Image.open(dst) as check:
        if check.tobytes()!=page.tobytes():raise ValueError('Packing changed a cell')
    return dict(src=str(name),size=page.size,ppm=reg['ppm'],rows=rows),dict(
        sha256=digest(dst),receipt=digest(receipt),revision='body-1')


def register(folder,out,takes,workwear=None):
    data={}
    for actor,keys in (('Dog',dict(Back=1)),('Rat',dict(Dodge=4))):
        cfg,meta=pack(folder,out,actor,keys)
        takes[cfg['src']]=meta
        data[actor]=cfg
    if workwear:
        cfg,meta=pack(workwear,out,'VaultFemale',dict(Dodge=8,Hit=5,Hit2=6))
        takes[cfg['src']]=meta
        data['Vault13Female']=cfg
    return data
