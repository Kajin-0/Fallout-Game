"""Read an authorized character archive without extracting originals into the project.

Stream and CRC check all members. Retain small, labelled previews outside Git.
"""
import argparse
import hashlib
import io
import json
import re
import stat
import time
import zipfile
from collections import Counter
from pathlib import Path, PurePosixPath

from PIL import Image, ImageDraw, ImageFont

def digest(data):
    return hashlib.sha256(data).hexdigest()

def classify(name):
    stem = PurePosixPath(name).stem
    if 'Old_Character/' in name:
        return 'original', stem.split(' - ')[-1], 'multi'
    if name.endswith('.txt'):
        return 'instructions', None, None
    stem = re.sub('Human_Male_', 'Male_Human_', stem, flags=re.I)
    stem = re.sub('lavstill', 'LayStill', stem, flags=re.I).replace('-', '_')
    parts = re.match(r'^(.*?)(?:_(Ref(?:_trans)?|(?:Chest|Chunk|Climb|Knockdown|LayStill|Rifle|SMG|Spear|Stand|Hammer|Knife|Pick|Pistol|Ripped|Tail)_.*|Idle|Walk|Hit|Dodge|Bite|Claw|Run|Punch|Bloodpool|Throw|Use|Chopped|Equip|Explode))?$', stem, re.I)
    actor, action = parts.groups()
    return ('guide' if action is None or 'ref' in action.lower() else 'strip'), actor, action or 'guide?'

def read(path, out):
    start = time.monotonic()
    out.mkdir(parents=True,exist_ok=True)
    thumbs = out / 'previews'
    thumbs.mkdir(exist_ok=True)
    with path.open('rb') as f:
        report = dict(file=path.name, size=path.stat().st_size,
                      sha256=hashlib.file_digest(f,'sha256').hexdigest(), entries=[])
    seen = set()
    total = 0
    with zipfile.ZipFile(path) as z:
        for i, meta in enumerate(z.infolist()):
            name = meta.filename
            pos = PurePosixPath(name)
            total += meta.file_size
            if (len(pos.parts)<2 or pos.parts[0]!='characters' or '..' in pos.parts
                    or '\\' in name or name.casefold() in seen or meta.flag_bits & 1
                    or ':' in name or stat.S_ISLNK(meta.external_attr >> 16)
                    or meta.file_size>150_000_000 or total>1_500_000_000):
                raise ValueError(f'Unsafe archive member {i}')
            seen.add(name.casefold())
            data = z.read(meta)
            kind, actor, action = classify(name) if not meta.is_dir() else ('directory', None, None)
            row = dict(id=i, member=name, bytes=len(data), sha256=digest(data),
                       crc32=f'{meta.CRC:08x}', kind=kind, actor=actor, action=action)
            report['entries'].append(row)
            if meta.is_dir():
                continue
            if kind == 'instructions':
                (out/'README_CHARACTER.txt').write_bytes(data)
                continue
            with Image.open(io.BytesIO(data)) as im:
                if im.format not in ('PNG','GIF','JPEG') or im.width*im.height>60000000:
                    raise ValueError(f'Unexpected image {i}')
                im.load()
                row.update(mode=im.mode, size=im.size, fmt=im.format, frames=im.n_frames if hasattr(im,'n_frames') else 1,
                           duration_ms=im.info.get('duration'), background=im.info.get('background'),
                           transparent=im.info.get('transparency'), corner=im.getpixel((0,0)))
                if im.mode=='RGBA': row['alpha']=im.getchannel('A').getextrema()
                if kind=='original':
                    row['dominant']=sorted(im.getcolors(), reverse=True)[:6]
                    im.thumbnail((840,1400),Image.Resampling.NEAREST)
                else:
                    im.thumbnail((680,800),Image.Resampling.LANCZOS)
                sample=Image.new('RGB',im.size,(62,63,69))
                sample.paste(im.convert('RGB'),mask=im.getchannel('A') if im.mode=='RGBA' else None)
                sample.save(thumbs/f'{i:03}.jpg',quality=92,subsampling=0)
            print(i,kind,actor,action,flush=True)
    report['duplicates'] = [[row['id'] for row in report['entries'] if row['sha256']==sha]
                            for sha,n in Counter(r['sha256'] for r in report['entries']).items() if n>1]
    report['seconds']=round(time.monotonic()-start,3)
    report['counts']=Counter(r['kind'] for r in report['entries'])
    report['male_vault']=[r['id'] for r in report['entries'] if r['actor']=='Male_Human_Vault_13']
    (out/'inventory.json').write_text(json.dumps(report,indent=2)+'\n')
    print({k:v for k,v in report.items() if k!='entries'})
    preview(out, report['male_vault'], 'vault')
    preview(out,[r['id'] for r in report['entries'] if r['kind'] in ('guide','strip') and r['id'] not in report['male_vault']], 'other')
    preview(out,[r['id'] for r in report['entries'] if r['kind']=='original'],'old')

def preview(out, ids, title):
    for start in range(0,len(ids),16):
        sheet=Image.new('RGB',(4*340,4*320),'#181d22')
        d=ImageDraw.Draw(sheet)
        for j,num in enumerate(ids[start:start+16]):
            x,y=340*(j%4),320*(j//4)
            with Image.open(out/'previews'/f'{num:03}.jpg') as im:
                im.thumbnail((335,290))
                sheet.paste(im,(x+(340-im.width)//2,y+23+(290-im.height)//2))
            d.text((x+8,y+4),f'{num:03}',fill='white',font=ImageFont.load_default(size=17))
        sheet.save(out/f'{title}-{start//16}.jpg',quality=91)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('zip',type=Path)
    parser.add_argument('private',type=Path)
    args=parser.parse_args()
    read(args.zip,args.private)
