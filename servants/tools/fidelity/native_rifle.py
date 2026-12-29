"""Install the common rifle on the existing four dedicated private pages.

All indices, rig-space markers, registered angles and world clocks stay put.
Only source rectangles, crop origins, shot light and projected shade change.
No write may follow a stage symlink back to the original installation.
"""
from hashlib import sha256
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from stage_guard import retire_link, writable
import json
import math
import os
import tempfile
from PIL import Image

PREFIX='huntingRifle/'
NAMES=('humanFrames','humanLayers','runCells')


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def data(text,name):
    i=text.index('const '+name+'=')+len(name)+7
    value,n=json.JSONDecoder().raw_decode(text,i)
    assert text[n]==';'
    return value,(i,n)


def links(source,view):
    # These pages are normally individual links except the run directory.
    root=source/'art/run'
    run=view/'art/run'
    if not run.is_symlink() or run.resolve()!=root:
        raise ValueError('Expected a fresh, isolated run directory')
    retire_link(view, run)
    run.mkdir()
    for f in root.iterdir():(run/f.name).symlink_to(f)


def seal(sheet,destination):
    destination.parent.mkdir(parents=True,exist_ok=True)
    sheet.save(destination,format='WEBP',method=3,quality=60,lossless=True,exact=True)
    with Image.open(destination) as check:
        if check.convert('RGBA').tobytes()!=sheet.tobytes():
            raise ValueError('Pixel mismatch after page round-trip')


def pack(images,ids,paths,root):
    # Rectangles include four transparent pixels of guard on every edge.
    # Bins share identical cells, including holds across different actions.
    unique={}
    for dest,tile in images:
        key=(tile.size,sha256(tile.tobytes()).digest())
        unique.setdefault(key,(tile,[]))[1].append(dest)
    bins={i:[] for i in ids}
    state={i:(0,0,0) for i in ids}
    for tile,refs in sorted(unique.values(),key=lambda v:(-v[0].height,-v[0].width)):
        w,h=tile.width+8,tile.height+8
        def place(i):
            x,y,bottom=state[i]
            if x+w>4096:x,y=0,bottom
            return max(bottom,y+h),y,x,i
        bottom,y,x,i=min(map(place,ids))
        if w>4096 or bottom>6144:raise ValueError('Page budget exceeded')
        state[i]=(x+w,y,bottom)
        bins[i].append((tile,x+4,y+4))
        for ref in refs:
            ref[:5]=[i,x+4,y+4,w-8,h-8]
    stats={}
    for i,entries in bins.items():
        width=max(x+im.width+4 for im,x,y in entries)
        canvas=Image.new('RGBA',(width,state[i][2]))
        for im,x,y in entries:canvas.paste(im,(x,y))
        path=paths[i]
        seal(canvas,root/path)
        stats[path]=dict(pixels=width*canvas.height,cells=len(entries),bytes=(root/path).stat().st_size)
    return stats


def make(source,out,entries,root):
    text=(source/'engine/frames.js').read_text()
    names=data(text,'humanSheets')[0]
    runs=data(text,'runSheets')[0]
    tables={k:data(text,k) for k in NAMES}
    frames,layers,run=[tables[k][0] for k in NAMES]
    pages=[i for i,p in enumerate(names) if p.startswith('art/human/Vault-huntingRifle-')]
    tracks=[i for i,p in enumerate(runs) if p.startswith('art/run/Vault-huntingRifle-')]
    if len(pages)!=3 or len(tracks)!=1:raise ValueError('Different page ownership')
    for poses,ids in [(frames,pages),(run,tracks)]:
        for actor,actions in poses.items():
            for k,rows in actions.items():
                own=actor=='Vault' and k.split('/')[0]=='huntingRifle'
                if any((c[0] in ids)!=own for row in rows for c in row if c):
                    raise ValueError('A source page belongs to another action')
    if any(c[0] in pages for actor in layers.values() for group in actor.values()
           for directions in group.values() for c in directions if c):
        raise ValueError('A source page belongs to an existing layer')
    lamps=layers['Vault']['lights']
    shade=layers['Vault']['shadows']
    expected={key for key in frames['Vault'] if key.startswith(PREFIX)}|{PREFIX+'Run'}
    if set(entries)!=expected:raise ValueError('Incomplete shared rifle')
    bodies=[];stride=[];aux=[]
    errors=[]
    for key,record in sorted(entries.items()):
        route=key==PREFIX+'Run'
        dest=run['Vault']['huntingRifle'] if route else frames['Vault'][key]
        page=out/record['src']
        recipe=page.resolve().with_name(key.replace('/','-')+'.json')
        raw=json.loads(recipe.read_bytes())['frames']
        with Image.open(page) as src:im=src.convert('RGBA')
        def crop(rect):
            x,y,w,h=rect[:4]
            return im.crop((x,y,x+w,y+h))
        for f,(row,existing,obs) in enumerate(zip(record['frames'],dest,raw,strict=True)):
            pose=key+':'+str(f)
            shade[pose]=[]
            light=[]
            for parts,body,meta in zip(row,existing,obs,strict=True):
                cell=parts[0]
                if cell[6]!=191.25:raise ValueError('Incorrect body density')
                body[5:7]=cell[4:6]
                mark=meta['joints'].get('muzzle')
                if (len(body)>=9)!=bool(mark):raise ValueError('Missing weapon socket')
                if mark:errors.append(math.dist(body[7:9],[k/1.5 for k in mark]))
                (stride if route else bodies).append((body,crop(cell)))
                for tile,target in zip(parts[1:3],(shade[pose],light)):
                    layer=[0]*5+tile[4:6]+[127.5/tile[6]]
                    target.append(layer)
                    aux.append((layer,crop(tile)))
            if bool(light)!=(pose in lamps) or len(light) not in (0,6):
                raise ValueError('Flash schedule differs')
            if light:lamps[pose]=light
    if len(bodies)!=522 or len(stride)!=120 or max(errors)>.005:
        raise ValueError('Different native registration')
    stats=pack(bodies,pages[:2],names,root)
    stats.update(pack(aux,pages[2:],names,root))
    stats.update(pack(stride,tracks,runs,root))
    for value,(i,j) in sorted(tables.values(),key=lambda row:-row[1][0]):
        # Retain the one-line-per-actor convention of the frame bank.
        if value is frames:
            payload='{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in value.items())+'\n}'
        else:payload=json.dumps(value,separators=(',',':'))
        text=text[:i]+payload+text[j:]
    (root/'frames.js').write_text(text)
    return dict(pages=stats,body=len(bodies),run=len(stride),layers=len(aux),markers=len(errors),
                max_native_marker_delta=max(errors),unique=sum(p['cells'] for p in stats.values()))


def install(source,view,bank,result,cache):
    rows=bank.get('Vault',{})
    if PREFIX+'Run' not in rows:return
    entries={k:v for k,v in rows.items() if k.startswith(PREFIX) and k.split('/')[1] not in ('Dodge','Draw','Unequip','React','Lower')}
    files={v['src']:result['takes'][v['src']] for v in entries.values()}
    recipe=dict(pages=files,engine=digest(source/'engine/frames.js'),code=digest(Path(__file__)))
    stamp=sha256(json.dumps(recipe,sort_keys=True).encode()).hexdigest()
    cache=cache.resolve()
    if cache.is_relative_to(source.parent):raise ValueError('Private cache required')
    cache.mkdir(parents=True,exist_ok=True)
    dest=cache/stamp
    if not dest.exists():
        temp=Path(tempfile.mkdtemp(dir=cache,prefix='rifle-'))
        audit=make(source,view,entries,temp)
        audit.update(stamp=stamp,frames=digest(temp/'frames.js'),inputs=files)
        for name,record in audit['pages'].items():
            record.update(before=digest(source/name),after=digest(temp/name))
        (temp/'receipt.json').write_text(json.dumps(audit,indent=1)+'\n')
        os.rename(temp,dest)
    audit=json.loads((dest/'receipt.json').read_text())
    if audit['stamp']!=stamp or audit['inputs']!=files or digest(dest/'frames.js')!=audit['frames']:
        raise ValueError('Different cache contents')
    links(source,view)
    for name,rec in audit['pages'].items():
        p=view/name
        if (not p.is_symlink() or p.resolve()!=source/name or digest(p)!=rec['before'] or
            digest(dest/name)!=rec['after']):raise ValueError('Different native page')
        retire_link(view, p)
        p.symlink_to(dest/name)
        result['overlays'][name]=rec
    frames=view/'engine/frames.js'
    if not frames.is_symlink() or frames.resolve()!=source/'engine/frames.js':
        raise ValueError('Expected a new frame registry')
    retire_link(view, frames)
    frames.symlink_to(dest/'frames.js')
    for key,item in entries.items():
        file=item['src']
        if not (view/file).is_symlink():raise ValueError('Only retire a staging link')
        retire_link(view, (view/file))
        del result['takes'][file]
        rows[key]={'native':True}
    result['native_rifle']=audit
