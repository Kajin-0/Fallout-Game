"""Second pass for privately checked sheet captions.

Read only explicitly reviewed captions. Verify the typed PRO and the archived
frame under that caption. A printed family can contain multiple wall members.
Paint never changes geometry. Write the link receipt even in preview mode.
"""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageFilter

from archive import Archive, KINDS
from frames import image_at
from labels import load
from register import locate


def read(p):
    return json.loads(p.read_bytes())


def check(ok, why):
    if not ok:
        raise ValueError(why)


def check_dither(pack, sheet, palette, target, mask, review):
    """A printed halftone can lose the phase of alternating coloured dots.
    Check all four panel interiors and the actual high-res panel separately.
    This path requires a personally verified matching filename caption.
    """
    check(review['printed']==int(review['caption'].split('-')[0]) and
          Path(review['frame']).stem==review['caption'].split('-')[-1] and
          review.get('use'), 'caption does not match')
    x,y=review['label']
    boxes=[(x+u,y+v,x+u+80,y+v+36) for u,v in [(-131,0),(-83,-12),(-99,24),(-51,12)]]
    check(mask.shape==(36,80), 'wrong diamond')
    probe=np.asarray(Image.fromarray(mask.astype('uint8')).filter(ImageFilter.MinFilter(7)))>0
    interior=np.asarray(target.convert('RGB'))[probe]
    check(interior.std(axis=0).mean()>5, 'flat material')
    def drift(rgb):
        colors=np.asarray(rgb)[probe]
        return np.max(np.abs(colors.mean(axis=0)-interior.mean(axis=0)))
    with pack.open(sheet['reference']) as fp,Image.open(fp) as reference:
        errors=[float(drift(reference.crop(b).convert('RGB'))) for b in boxes]
    with Image.open(palette) as swatch:
        check(drift(swatch.convert('RGB').resize((80,36)))<4,'swatch colour drift')
    check(max(errors)<4,'unconfirmed repeated plate')
    return dict(box=boxes[0],averagedRGB=errors)


def positions(page, mask, gray, kind, review):
    h,w = gray.shape
    x,y = review['label']
    if kind == 4:
        check((w,h)==(80,36), 'non-standard projection')
        boxes = [(x+a,y+b,x+a+w,y+b+h) for a,b in
                 [(-131,0),(-83,-12),(-99,24),(-51,12)]]
        probe = np.array(Image.fromarray(mask.astype('uint8')).filter(ImageFilter.MinFilter(7))) > 0
    else:
        boxes = [review['panel']]
        probe = mask
    check(probe.sum()>=32, 'too few pixels')
    hits = [locate(page,gray,probe,b,kind) for b in boxes]
    hits = [v for v in hits if v and v['error']<=11 and
            (v['agreement']>=.61 or (kind==4 and v['error']<=6.8))]
    check(hits, 'unconfirmed guide')
    if kind == 4 and gray[probe].std()<1:
        # The plate is flat. The four interior positions alone cannot
        # distinguish it. Verify all four, the caption and the neighbours.
        check(len(hits)==4 and all(v['error']<2 for v in hits) and
              review.get('shadow') and review.get('neighbours'), 'flat guide')
        return dict(hits[0],box=boxes[0])
    return max(hits,key=lambda a:a['agreement']-a['error']*.02)


def cut_panel(image, page, box, gray, mask, kind, shadow):
    rect = [round(v*image.size[n%2]/page.shape[1-n%2]) for n,v in enumerate(box)]
    paint = image.crop(rect).convert('RGBA')
    check(min(paint.width/gray.shape[1],paint.height/gray.shape[0])>1, 'no remaster')
    region = Image.fromarray(mask.astype('uint8')*255)
    core = region.filter(ImageFilter.MinFilter(7 if kind==4 else 3))
    interior = np.array(core)>0
    probe = np.asarray(paint.convert('L').resize(region.size)).astype('f')[interior]
    a = gray[interior].astype('f')
    check(a.size>20 and probe.std()>=1, 'missing material')
    drift = float(np.abs(a-probe).mean())
    corr = float(np.mean((a-a.mean())*(probe-probe.mean()))/max(.001,a.std()*probe.std()))
    if shadow:
        # A bright contact-sheet background must not turn unlit recesses
        # into paved rooms. Use the supplied surface at its actual resolution
        # and restore the archive's low light level, retaining the grain.
        check(kind==4 and a.std()<1 and a.mean()<18, 'not a shade plate')
        rgb = np.asarray(paint.convert('RGB')).astype('f')
        rgb = rgb-rgb[np.asarray(core.resize(paint.size))>200].mean(axis=0)+a.mean()
        paint = Image.fromarray(np.clip(rgb,0,255).astype('uint8')).convert('RGBA')
    else:
        check(drift < 27 and (corr>.16 or drift<10 or (kind==4 and drift<21 and a.std()>10)),
              'different remaster')
    guard = core.filter(ImageFilter.GaussianBlur(.6)) if kind==4 else region
    paint.putalpha(Image.composite(paint.getchannel('A'),Image.new('L',paint.size),
                                    guard.resize(paint.size,Image.Resampling.BILINEAR)))
    return paint,dict(rect=rect,drift=round(drift,2),similarity=round(corr,3),shade=shadow)


def build(args):
    dat = Archive(args.dat)
    kit = args.kit
    plan = read(args.plan)
    catalog = read(kit/'catalog.json')
    source = kit/'survey'/'pieces.json'
    pieces = read(source)
    index = {p['id']:p for p in catalog['pieces']}
    known = {p.get('rgbaSHA256'):p for p in catalog['pieces']}
    frames = read(args.records/'frames.json')
    exclusions = read(args.records/'accepted-adjustments.json')
    evidence = read(args.records/'verified.json')
    for row in pieces:
        if row.get('extra'):
            known[row['extra']['rgbaSHA256']]=row['extra']
    pal = bytes(min(255,round(x*255/63)) for x in dat.read('color.pal')[:768])
    report = {}
    with ZipFile(args.pack) as pack:
        for num in sorted(set(a['source'] for a in plan)):
            sheet = catalog['sources'][num]
            file = sheet['file']
            kind = KINDS.index(Path(file).stem.split('_')[0].lower())
            page = load(pack,sheet['reference'])
            with pack.open(file) as raw, Image.open(raw) as photo:
                for r in (a for a in plan if a['source']==num):
                    title = r['frame']
                    info = report[title] = dict(caption=r,source=file,sha256=sheet['sha256'])
                    try:
                        n = r['printed']
                        lo,hi = r.get('range',[n,n])
                        check(lo<=n<=hi and hi-lo<=32,'wrong member')
                        pid = (kind<<24)+n+1
                        proto = dat.proto(pid)
                        fid = proto['fid']
                        check(proto['pid']==pid and fid>>24==kind and dat.art(fid)==title,'typed mismatch')
                        data = dat.read(title)
                        size,offset,pix,count,rate = image_at(data)
                        targets = []
                        for p in pieces:
                            if 'registration' in p or 'extra' in p or p['id'] in exclusions['skip']:
                                continue
                            f = frames[p['id']]
                            if f['fid']!=fid or f['source']!=title or f['frame'] or p.get('loop'):
                                continue
                            if kind!=4 and f['pid']!=pid:
                                continue
                            if image_at(data,f['rotation'])[2]==pix and list(size)==p['pixels']:
                                targets.append(p)
                        check(targets, 'no unassigned pose')
                        img = Image.frombytes('P',size,pix)
                        img.putpalette(pal)
                        mask = np.asarray(img)>0
                        gray = np.asarray(img.convert('L'))
                        if r.get('caption') and kind==4:
                            hit = check_dither(pack,sheet,kit/index[r['use']]['art'],img,mask,r)
                        else:
                            hit = positions(page, mask, gray, kind, r)
                        info.update(pid=pid,fid=fid,proto=proto['file'],frames=count,proof=hit)
                        if 'use' in r:
                            key = r['use']
                            p = index[key]
                            check(not p.get('legacyIssue') and key not in exclusions.get('hold',{})
                                  and p['source']==num,'retired or different sheet')
                            box = evidence[key]['guide']
                            if kind==4:
                                check(abs(box[0]-r['label'][0]+92)<77 and abs(box[1]-r['label'][1])<=40,
                                      'wrong tile family')
                                align = [0,0,1,1]
                            else:
                                a,b,c,d = box
                                l,t,u,v = hit['box']
                                overlap = max(0,min(c,u)-max(a,l))*max(0,min(d,v)-max(b,t))
                                check(overlap>.60*size[0]*size[1],'insufficient registered overlap')
                                align = [(a-l)/size[0],(b-t)/size[1],(c-a)/size[0],(d-b)/size[1]]
                            info.update(reused=key,align=align)
                            for q in targets:
                                q['registration']=[key,align]
                        else:
                            cut,receipt = cut_panel(photo,page,hit['box'],gray,mask,kind,r.get('shadow',False))
                            digest = hashlib.sha256(cut.tobytes()).hexdigest()
                            check(digest not in known,'duplicate image')
                            key='registration-'+digest[:20]
                            path='survey/coats/'+key+'.png'
                            art=dict(id=key,art=path,thumb=path,pixels=list(cut.size),
                                     rgbaSHA256=digest,tags=['panel',KINDS[kind]])
                            known[digest]=art
                            if args.apply:
                                check(not (kit/path).exists() or Image.open(kit/path).tobytes()==cut.tobytes(),
                                      'image name collision')
                                if not (kit/path).exists():
                                    cut.save(kit/path)
                            info.update(receipt,art=art)
                            for q in targets:
                                q['extra']=art
                        info['ids']=[q['id'] for q in targets]
                    except (ValueError,KeyError,IndexError) as error:
                        info['hold']=str(error)
    args.report.write_text(json.dumps(report,indent=1))
    if args.apply:
        tmp=source.with_suffix('.pending')
        tmp.write_text(json.dumps(pieces,separators=(',',':')))
        tmp.replace(source)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    for name in ['dat','pack','kit','records','plan','report']:
        ap.add_argument(name,type=Path)
    ap.add_argument('--apply',action='store_true')
    build(ap.parse_args())
