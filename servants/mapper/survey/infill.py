"""Search unused cells after the ordinary kit has been matched.

No sprite name, caption offset or appearance alone can license a match.
Check typed prototype and frame, the old printed panel and the local
remaster. Reject contact with lettering, previous crops and unsupported
sheet variants. Results remain optional private substitutions.
"""
import argparse
from collections import defaultdict, Counter
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageFilter

from archive import Archive, KINDS
from frames import image_at
from register import locate, load


def boxes(x, y, end, size, kind, grouped=False):
    w, h = size
    if kind == 4:
        # Four projections of the same tile around the caption.
        for dx, dy in [(-131, 0), (-83, -12), (-99, 24), (-51, 12)]:
            yield x+dx, y+dy, x+dx+w, y+dy+h
    else:
        l = (x+end-w)//2
        yield l-18, y-h-38, l+w+18, y+5
        if grouped and kind == 3:
            # A caption sits under the left wing of an assembled corner.
            # A single member may lie much farther right or at the ridge.
            # Bound each raster search independently.
            for offset in range(-120,400,130):
                for rise in (-143,1):
                    yield l+offset,y-h+rise,l+offset+129+w,y+rise+143


def verify(page, mask, ink, label, kind, grouped=False):
    x, y, end = label[:3]
    h, w = ink.shape
    if min(w, h) < 6 or w*h > 78000:
        return
    samples = mask
    if kind == 4:
        if (w, h) != (80, 36):
            return
        samples = np.array(Image.fromarray(mask.astype('uint8')).filter(ImageFilter.MinFilter(7))) > 0
    best = None
    seen = set()
    for i, window in enumerate(boxes(x, y, end, (w, h), kind, grouped)):
        if kind == 3 and i == 1 and best:
            return best  # Keep the existing direct hit before trying the wings.
        hit = locate(page, ink, samples, window, kind)
        if not hit or hit['error'] > 10.5 or hit['agreement'] < (.67 if kind == 4 else .88):
            continue
        l, t, r, b = hit['box']
        if (l,t) in seen:
            continue
        seen.add((l,t))
        if kind != 4 and b > y and np.any(mask[y-t:y-t+8, max(0,x-l-2):end-l+2]):
            continue
        if not best or hit['agreement'] > best['agreement']:
            best = hit
    return best


def overlaps(where, mask, used):
    l, t, r, b = where
    for i, j, u, v in used:
        if min(r,u) <= max(i,l) or min(v,b) <= max(j,t):
            continue
        if mask[max(t,j)-t:min(v,b)-t,max(l,i)-l:min(r,u)-l].sum() > mask.sum()*.15:
            return True
    return False


def restore(colour, size, box, mask, ink, kind, reviewed=False):
    w, h = size
    factors = colour.width / w, colour.height / h
    rect = [round(value*factors[i%2]) for i, value in enumerate(box)]
    crop = colour.crop(rect).convert('RGBA')
    original = Image.fromarray(mask.astype('uint8')*255)
    h, w = ink.shape
    gray = Image.new('RGB', crop.size)
    gray.paste(crop, mask=crop.getchannel('A'))
    tone = np.array(gray.convert('L').resize((w,h)), dtype='f')
    inside = np.array(original.filter(ImageFilter.MinFilter(7 if kind == 4 else 3))) > 0
    a, b = ink[inside].astype('f'), tone[inside]
    if a.size < 64 or a.mean() < 15 or a.std() < 6:
        return
    difference = float(np.abs(a-b).mean())
    similarity = float(np.mean((a-a.mean())*(b-b.mean()))/max(.01,a.std()*b.std()))
    # Low contrast dirt has little high frequency covariance when the
    # remaster smooths the original noise. A locally inspected panel
    # may substitute only after the printed and source checks above.
    threshold = .38 if kind == 4 else .55
    if kind == 4 and reviewed and difference < 11 and b.std() > 3:
        threshold = .16
    if difference > 24 or similarity < threshold:
        return
    if ((a > 22) & (b < 6)).sum() > a.size*.025:
        return
    # Leave source seams, shadows and the border near adjacent cells.
    if kind == 4:
        guard = original.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.65))
        guard = guard.resize(crop.size, Image.Resampling.BILINEAR)
        crop.putalpha(Image.composite(crop.getchannel('A'), Image.new('L',crop.size), guard))
    else:
        crop.putalpha(Image.composite(crop.getchannel('A'),Image.new('L',crop.size),
                                      original.resize(crop.size,Image.Resampling.NEAREST)))
    return crop, dict(rect=rect, drift=round(difference,3), tone=round(similarity,3))


def read(p):
    return json.loads(p.read_bytes())


def build(args):
    dat = Archive(args.dat)
    catalog = read(args.kit/'catalog.json')
    frames = read(args.records/'frames.json')
    lettering = read(args.labels)
    known = read(args.verified)
    choices = read(args.adjustments)
    dest = args.kit/'survey'
    rows = read(dest/'pieces.json')
    wanted, mapped = defaultdict(list), {}
    banned, large = set(), set()
    for p in rows:
        p.pop('extra',None)
        key = p['id']
        f = frames[key]
        if f['frame'] or p.get('registration') or key in choices.get('skip',[]):
            continue
        wanted[f['fid']].append(key)
    for data in known.values():
        for r in data.get('confirmed',[]):
            banned.add(r['fid'])
    for p in catalog['pieces']:
        large.add(p.get('rgbaSHA256'))
    pal = bytes(min(255,round(x*255/63)) for x in dat.read('color.pal')[:768])
    stats = Counter()
    pixels = {}
    with ZipFile(args.pack) as pack:
        for index, group in enumerate(catalog['sources']):
            sheet = group['file']
            if not sheet.startswith(('Map/Tiles_', 'Map/Scenery_', 'Map/Walls_')):
                continue
            kind = KINDS.index(Path(sheet).stem.split('_')[0].lower())
            page = group['reference']
            used = [catalog['guides'][p['id']]['rect'] for p in catalog['pieces'] if p['source']==index]
            guide = load(pack, page)
            candidates = {}
            for label in lettering[page]:
                x, y, end, text, quality = label
                if y < 60 or quality < .82 or not text.replace('/','').isdigit() or text.count('/') > 1:
                    continue
                if kind != 4 and len(text) < 3:
                    continue
                ns = [int(n) for n in text.split('/') if n]
                if not ns or ns[-1]-ns[0] > 20 or ns[-1]>65534:
                    continue
                for n in range(ns[0],ns[-1]+1):
                    pid = (kind<<24) + n+1
                    try:
                        proto = dat.proto(pid)
                        fid = proto['fid']
                        if (pid != proto['pid'] or fid not in wanted or fid in banned
                                or (fid>>24) != kind or fid in candidates):
                            continue
                        asset = dat.art(fid)
                        raw = dat.read(asset)
                        size, _, data, count, _ = image_at(raw)
                    except (IndexError, KeyError, ValueError):
                        continue
                    im = Image.frombytes('P',size,data)
                    im.putpalette(pal)
                    ink, mask = np.array(im.convert('L')), np.array(im)>0
                    hit = verify(guide, mask, ink, label, kind, args.wings and len(ns)==2)
                    if not hit:
                        stats['unconfirmed'] += 1
                        continue
                    panel = kind == 4 and any(abs((l+r)/2-x+52) < 64 and
                        abs((t+b)/2-y-24) < 36 for l,t,r,b in used)
                    if panel or overlaps(hit['box'], mask, used):
                        stats['existing'] += 1
                        continue
                    keys = [key for key in wanted[fid] if frames[key]['source']==asset and
                            (kind==4 or frames[key]['pid']==pid) and
                            image_at(raw,frames[key]['rotation'])[2]==data]
                    if not keys:
                        continue
                    record = dict(pid=pid,proto=proto['file'],fid=fid,frame=asset,tag=label,proof=hit,
                                  page=page,source=sheet,sha256=group['sha256'],ids=keys)
                    candidates[fid] = (mask, ink, record)
            if not candidates:
                continue
            with pack.open(sheet) as fp, Image.open(fp) as image:
                for fid,(mask,ink,record) in candidates.items():
                    reviewed = record['pid'] in choices.get('cleared_panels',[])
                    out = restore(image, guide.shape[::-1], record['proof']['box'], mask, ink, kind, reviewed)
                    if not out:
                        stats['remaster mismatch'] += 1
                        continue
                    cut, info = out
                    digest = hashlib.sha256(cut.tobytes()).hexdigest()
                    if digest in large or digest in pixels:
                        stats['duplicate'] += 1
                        continue
                    name = 'registration-'+digest[:20]
                    path = 'survey/coats/'+name+'.png'
                    art = dict(id=name,art=path,thumb=path,pixels=list(cut.size),
                               rgbaSHA256=digest,tags=['panel',KINDS[kind]])
                    if args.apply:
                        file = args.kit/path
                        file.parent.mkdir(exist_ok=True)
                        cut.save(file)
                    pixels[digest] = dict(**record,**info,art=art)
                    for key in record['ids']:
                        mapped[key] = art
                    banned.add(fid)
                    stats[KINDS[kind]] += 1
            print(sheet,len(candidates),len(mapped),flush=True)
    for p in rows:
        if p['id'] in mapped:
            p['extra'] = mapped[p['id']]
    args.audit.write_text(json.dumps(dict(stats=stats,entries=pixels)))
    if args.apply:
        swap = dest/'pieces.pending'
        swap.write_text(json.dumps(rows,separators=(',',':')))
        swap.replace(dest/'pieces.json')
    print(len(mapped),len(pixels),dict(stats))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for field in ('dat','pack','kit','records','labels','verified','adjustments','audit'):
        parser.add_argument(field,type=Path)
    parser.add_argument('--wings',action='store_true',help='Verify the individual pieces of printed wall groups')
    parser.add_argument('--apply',action='store_true')
    build(parser.parse_args())
