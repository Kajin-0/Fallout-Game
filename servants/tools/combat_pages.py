"""Generate lossless play-scale sprite pages from the final, registered art.

Usage: python3 tools/combat_pages.py OUTPUT.js (requires Pillow with WebP).
For byte comparison with the shipped Skilldex build, use Pillow 12.1.0
with libwebp 1.6.0. Pillow 13 changes the resampled pixels before encoding.
No reference imagery or intermediate renders are used. The original sources
remain available to the full-size viewer and close-up paths.
"""
import base64
import hashlib
import io
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SIDE = 368
PAD = 3


def read(file, name):
    src = (ROOT / 'engine' / (file + '.js')).read_text()
    pos = re.search(r'const ' + name + r'\s*=\s*', src).end()
    return json.JSONDecoder().raw_decode(src, pos)[0]


def leaves(obj):
    if isinstance(obj, dict):
        for child in obj.values():
            yield from leaves(child)
    elif obj and isinstance(obj[0], int):
        yield obj
    elif obj:
        for child in obj:
            yield from leaves(child)


def sources():
    jobs = {}
    aliases = {}

    def register(file, label, scale):
        if file not in aliases:
            aliases[file] = hashlib.sha256((ROOT / file).read_bytes()).hexdigest()
        job = jobs.setdefault((aliases[file], scale), (file, [], scale, {}))
        job[1].append(label)
        return job[3]

    # Only common in-world combat poses justify a second scale. The
    # dedicated run, interaction and cinematic banks remain native-only.
    files = read('frames','humanSheets')
    groups = [register(f, 'Human motion ' + str(i), .45 if '/Vault-' in f else .56)
              for i,f in enumerate(files)]
    def hot(skin,key):
        if key.startswith('body/'):
            return key.split('/')[1] in ('Back','Forward','Prone','Supine','Pool')
        if '/Stop' in key:
            return skin in ('Vault','Combat') and key.startswith('huntingRifle/')
        return True

    for skin,actions in read('frames','humanFrames').items():
        for key,poses in actions.items():
            if hot(skin,key):
                for i,x,y,w,h,*_ in leaves(poses):
                    groups[i][x,y,w,h] = None
    for i,x,y,w,h,*_ in leaves(read('frames','humanLayers')):
        groups[i][x,y,w,h] = None
    for x,y,w,h,*_ in leaves(read('frames','humanGround')):
        groups[-2][x,y,w,h] = None
    angles = set()
    for skin,poses in read('identity-data','identityIndex').items():
        for key,record in poses.items():
            if (key.isdigit() and int(key)<400) or ('/' in key and '/Run:' not in key and hot(skin,key.split(':')[0])):
                angles.update(record[::2])
    heads = read('identity-data','identityRects')
    for i, file in enumerate(read('identity-data','identitySources')):
        group = register(file, 'Appearance ' + 'ABCD'[i], .60)
        for angle,rect in enumerate(heads[i][:read('identity-data','terminalHeadStart')]):
            if rect and angle in angles:
                group[tuple(rect[:4])] = None
    city = read('city-data','cityFrames')
    for name, file in read('city-data','cityPages').items():
        group = register(file, name, .62)
        for rect in leaves(city[name]):
            group[tuple(rect[:4])] = None
    for kind, label in [('dog','Courtyard dog'), ('rat','Stacks rats')]:
        group = register('art/'+kind+'.webp', label, .58)
        for rect in leaves(read(kind+'-data',kind+'Atlas')['frames']):
            group[tuple(rect[:4])] = None
    rad = register('art/rad-adult.webp', 'rad-adult.webp', .94)
    for rect in leaves(read('modules','adultFrames31')):
        rad[tuple(rect[:4])] = None

    for name,file in read('frames','lastDrawFrames').items():
        if not re.match(r'(shift|punch|react|kick)-',name) or name=='shift-faces.webp':
            continue
        with Image.open(ROOT / file) as im:
            vault = '-Vault.' in name
            kind = name.split('-')[0]
            w = dict(shift=im.width//(9 if name in ('shift-Peasant.webp','shift-T51b.webp',
                     'shift-Enclave.webp') else 17), kick=384,
                     punch=384 if vault else 320, react=384 if vault else 320)[kind]
            h = im.height//6
            assert im.width%w==im.height%h==0
            group = register(file,name, min(1, 153/h) if kind=='shift' else .6)
            for y in range(0,im.height,h):
                for x in range(0,im.width,w):
                    group[x,y,w,h] = None
    return [job for job in jobs.values() if job[3]]


def compact_tile(source):
    # The original encoder can normalize invisible RGB. Use its decoded
    # pixels as the contract, including every channel under zero alpha.
    original = io.BytesIO()
    source.save(original, 'WEBP', lossless=True, method=3, quality=50)
    rgba = Image.open(original).convert('RGBA')
    candidate = io.BytesIO()
    rgba.save(candidate, 'WEBP', lossless=True, exact=True, method=4, quality=75)
    if candidate.tell() < len(original.getbuffer()):
        decoded = Image.open(candidate).convert('RGBA')
        if decoded.size == rgba.size and decoded.tobytes() == rgba.tobytes():
            return candidate.getvalue()
    return original.getvalue()


def split(job):
    file, labels, factor, rects = job
    im = Image.open(ROOT / file).convert('RGBA')
    pages, cells = [], {}
    canvas = None
    def flush():
        if canvas is not None:
            tile = compact_tile(canvas.crop((0,0,right,y+row)))
            pages.append('data:image/webp;base64,' + base64.b64encode(tile).decode())
    # Resample each cell independently in premultiplied space. Never filter
    # across a neighbour. Keep a transparent gutter on every side.
    for u,v,w,h in rects:
        assert 0<=u<u+w<=im.width and 0<=v<v+h<=im.height, (file,u,v,w,h)
        cell = im.crop((u,v,u+w,v+h))
        a,b = max(1,round(w*factor)),max(1,round(h*factor))
        if (a,b)!=(w,h):
            cell=cell.resize((a,b),Image.Resampling.LANCZOS)
        width,height = a+2*PAD,b+2*PAD
        if canvas is not None and x+width>SIDE:
            x,y,row = 0,y+row,0
        if canvas is None or y+height>SIDE:
            flush()
            canvas=Image.new('RGBA',(max(SIDE,width),max(SIDE,height)))
            x=y=row=right=0
        canvas.paste(cell,(x+PAD,y+PAD))
        cells[f'{u},{v},{w},{h}'] = [len(pages),x+PAD,y+PAD,a,b]
        x+=width
        right,row=max(right,x),max(row,height)
    flush()
    return labels, cells, pages


if __name__ == '__main__':
    dest = Path(sys.argv[1])
    jobs = sources()
    count = n = 0
    with dest.open('w') as out, ThreadPoolExecutor(max_workers=min(4,os.cpu_count() or 1)) as pool:
        out.write('window.GATE_PLAY_PAGES=[\n')
        for labels,cells,pages in pool.map(split,jobs):
            count+=len(cells)
            n+=len(pages)
            out.write(json.dumps((labels,cells,pages),separators=(',',':'))+',\n')
        out.write('];\n')
    print(f'{count} cells in {n} small pages, {dest.stat().st_size/2**20:.1f} MiB')
