"""Pack intact registered frames, or split returns for review. Never install art."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import struct

from PIL import Image, ImageChops

NEAREST = Image.Resampling.NEAREST
MAX_SIDE = 8192


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def pixels(im):
    return digest(struct.pack('>II', *im.size) + im.tobytes())


def rgba(im):
    # Ignore RGB under palette index zero, preserving every visible value.
    a = im.convert('RGBA')
    mask = a.getchannel('A')
    require(mask.getbbox() and not sum(mask.histogram()[1:255]), 'Expected nonempty binary source mask')
    return Image.composite(a, Image.new('RGBA', a.size), mask)


def slug(s):
    require(re.fullmatch('[A-Za-z0-9][A-Za-z0-9_-]{0,95}', s), 'Unsafe ID')
    return s


def write(path, data):
    with path.open('x', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write('\n')


def make_plan(spec, source, out):
    """Use native pixel edge coordinates. Rectangles are half-open throughout."""
    side = spec['size']
    require(isinstance(side, int) and 1 <= side <= MAX_SIDE, 'Unsupported resolution')
    key = tuple(spec['key'])
    require(len(key) == 3 and all(type(n) is int and 0 <= n <= 255 for n in key), 'Bad key')
    root = out / 'Sheets'
    out.mkdir(parents=True)
    root.mkdir()
    native = out / 'native'
    native.mkdir()
    pieces, seen, names, ids, pages = [], set(), set(), set(), []
    for page in spec['pages']:
        grid = page['grid']
        require(type(grid) is int and 0 < grid <= 16 and side % grid == 0 and
                len(page['members']) == grid ** 2, 'Invalid or incomplete grid')
        w = side // grid
        name = slug(page['name']) + '.png'
        require(name.casefold() not in names, 'Repeated filename')
        names.add(name.casefold())
        dst = Image.new('RGB', (side, side), key)
        crops = []
        for d in page['members']:
            ident = slug(d['id'])
            require(ident.casefold() not in ids, 'Duplicate ID')
            ids.add(ident.casefold())
            with Image.open(source / (ident + '.png')) as inp:
                require(inp.format=='PNG' and inp.n_frames==1, 'Expected single PNG frame')
                raw = rgba(inp)
            box = raw.getbbox()
            ink = raw.crop(box)
            # Mirrored copies are not new work. Different native anchors are metadata.
            for variant in [ink, ink.transpose(Image.Transpose.FLIP_LEFT_RIGHT)]:
                require(pixels(variant) not in seen, 'Duplicate or mirror ' + ident)
            seen.add(pixels(ink))
            colors = ink.getcolors(ink.width * ink.height)
            contrast = min(max(abs(a-b) for a, b in zip(rgb, key))
                           for _, rgb in colors if rgb[3])
            require(contrast >= 32, 'Unsafe key for ' + ident)
            raw.save(native / (ident + '.png'))
            crops.append((raw, box, ink, contrast))
        # Reserve at least a tenth of the cell at each edge. Never shrink a source.
        max_zoom = (w - 2 * ((w + 9) // 10)) // max(max(c[2].size) for c in crops)
        z = page.get('scale', max_zoom)
        require(type(z) is int and 1 <= z <= max_zoom, 'Sheet too dense or zoom unsafe')
        for j, (d, (raw, box, ink, contrast)) in enumerate(zip(page['members'], crops)):
            r, c = divmod(j, grid)
            a, b = c*w, r*w
            iw, ih = ink.width*z, ink.height*z
            l, t = (w-iw)//2, (w-ih)//2
            x, y = a+l, b+t
            enlarged = ink.resize((iw, ih), NEAREST)
            dst.paste(enlarged, (x, y), enlarged)
            dx, dy = x-z*box[0], y-z*box[1]
            px, py = d['anchor']
            pieces.append(dict(d, sheet=name, size=[side, side], key=key, grid=grid,
                               slot=j+1, row=r+1, column=c+1, cell=[a,b,a+w,b+w],
                               native=list(raw.size), trim=box, visible=[x,y,x+iw,y+ih],
                               padding=[l,t,w-iw-l,w-ih-t], scale=z, shift=[dx,dy],
                               inverse_numerator=[-dx,-dy], inverse_divisor=z,
                               pin=[px*z+dx, py*z+dy], key_clearance=contrast,
                               rgba_hash=pixels(raw), visible_hash=pixels(ink),
                               alpha_hash=pixels(raw.getchannel('A'))))
        dst.save(root / name, compress_level=9)
        pages.append(dict(file=name, grid=grid, sha256=digest((root/name).read_bytes())))
    result = dict(version=1, pages=pages, cells=pieces)
    check_manifest(json.loads(json.dumps(result)))
    write(out/'manifest.json', result)
    fields = sorted({k for d in pieces for k in d})
    with (out/'manifest.csv').open('x', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fields)
        writer.writeheader()
        for d in pieces:
            writer.writerow({k:json.dumps(v, ensure_ascii=False, sort_keys=True) if isinstance(v,(list,tuple,dict))
                             else v for k,v in d.items()})
    return result


def check_manifest(data):
    require(data['version'] == 1, 'Unsupported manifest')
    expected, ids = {}, set()
    for p in data['pages']:
        name, g = p['file'], p['grid']
        require(name == slug(Path(name).stem)+'.png' and name not in expected, 'Bad page')
        rows = [d for d in data['cells'] if d['sheet'] == name]
        require(len(rows) == g*g and 0 < g <= 16, 'Incomplete page')
        for i,d in enumerate(rows):
            ident = slug(d['id'])
            require(ident not in ids, 'Repeated ID')
            ids.add(ident)
            side = rows[0]['size'][0]
            w = side//g
            x,y = (i%g)*w,(i//g)*w
            require(0 < side <= MAX_SIDE and side % g == 0 and d['size']==[side,side]
                    and d['grid']==g and d['slot']==i+1 and d['cell']==[x,y,x+w,y+w],
                    'Invalid or overlapping cells')
            z = d['scale']
            dx,dy = d['shift']
            l,t,r,b = d['trim']
            nw,nh = d['native']
            require(type(z) is int and z>0 and 0<=l<r<=nw and 0<=t<b<=nh, 'Bad native bounds')
            vl,vt,vr,vb = dx+l*z,dy+t*z,dx+r*z,dy+b*z
            require(d['visible']==[vl,vt,vr,vb] and d['padding']==[vl-x,vt-y,x+w-vr,y+w-vb]
                    and min(d['padding'])*10 >= w, 'Invalid gutter')
            require(d['pin']==[a*z+k for a,k in zip(d['anchor'],d['shift'])]
                    and d['inverse_divisor']==z and d['inverse_numerator']==[-dx,-dy],
                    'Inconsistent registration')
        expected[name] = rows
    require(len(ids)==len(data['cells']) and ids, 'Unassigned cell')
    return expected


def distance(im, key):
    diff = ImageChops.difference(im, Image.new('RGB', im.size, tuple(key)))
    r,g,b = diff.split()
    return ImageChops.lighter(ImageChops.lighter(r,g),b)


def split_cell(tile, d, ref, ratio, origin, global_match=False):
    """Restore native pixels only for exact repeats. Retain changed contours unclipped."""
    key = d['key']
    z = d['scale']
    a,b,x,y = d['cell']
    w = x-a
    delta = [d['shift'][0]-a, d['shift'][1]-b]
    model = Image.new('RGB', (w,w), tuple(key))
    stamp = ref.resize((ref.width*z,ref.height*z), NEAREST)
    model.paste(stamp, tuple(delta), stamp)
    checks = []
    anchor = [v*ratio-k for v,k in zip(d['pin'], origin)]
    # A nearest-neighbour enlarged, unchanged return can be reconstructed exactly.
    if global_match or tile.tobytes() == model.resize(tile.size, NEAREST).tobytes():
        l,t,r,s = d['trim']
        sample = tile.resize(model.size, NEAREST).crop((delta[0]+l*z,delta[1]+t*z,
                                                       delta[0]+r*z,delta[1]+s*z))
        stamp = sample.resize((r-l,s-t), NEAREST).convert('RGBA')
        stamp.putalpha(distance(stamp.convert('RGB'), key).point(lambda v: 255 if v else 0))
        candidate = Image.new('RGBA',ref.size)
        candidate.paste(stamp,(l,t),stamp)
        anchor = [((v+o)/ratio-bias)/z for v,o,bias in zip(anchor,origin,d['shift'])]
        require(pixels(candidate)==d['rgba_hash'] and pixels(candidate.getchannel('A'))==d['alpha_hash']
                and all(abs(px-py)<1e-6 for px,py in zip(anchor,d['anchor'])), 'Inverse failed')
        return candidate, dict(status='unchanged', anchor=anchor, pixels_per_native=1,
                               rgba_hash=pixels(candidate), warnings=[])
    dist = distance(tile,key)
    mask = dist.point(lambda v: 0 if v <= 8 else 255)
    box = mask.getbbox()
    if not box:
        return None, dict(status='review', warnings=['empty cell'])
    tw,th = tile.size
    if min(box[0],box[1],tw-box[2],th-box[3]) < .03*tw:
        checks.append('touching or contaminated gutter')
    borders = [(0,0,tw,th//16),(0,0,tw//16,th),(0,15*th//16,tw,th),(15*tw//16,0,tw,th)]
    if any(dist.crop(b).getextrema()[1] > 2 for b in borders):
        checks.append('background differs at margin')
    expected = distance(model, key).point(lambda v: 255 if v else 0)
    eb = expected.getbbox()
    if max(abs(x/tw-y/w) for x,y in zip(box,eb)) > .018:
        checks.append('shift or changed extent')
    scaled = mask.resize((w,w),NEAREST)
    inter = ImageChops.darker(expected,scaled).histogram()[255]
    union = ImageChops.lighter(expected,scaled).histogram()[255]
    iou = inter/union
    if iou < .88:
        checks.append('outline or slot mismatch')
    if inter < expected.histogram()[255]*.97:
        checks.append('possible missing component')
    # Avoid entrusting subpixel changes or generated edges to an old stencil.
    # The untouched keyed slot remains available for manual matte correction.
    candidate = tile.convert('RGBA')
    candidate.putalpha(mask)
    return candidate.crop(box), dict(status='review', warnings=checks or ['changed content'],
        crop=list(box), anchor=[q-o for q,o in zip(anchor,box)], pixels_per_native=z*ratio,
        overlap=round(iou,4))


def split(manifest, incoming, out):
    data = json.loads(manifest.read_bytes())
    expected = check_manifest(data)
    batch = {}
    for file in sorted(incoming.iterdir()):
        require(file.is_file() and not file.is_symlink() and file.suffix.lower()=='.png',
                'Only regular PNG files in the inbox')
        name = file.stem.removesuffix('_remastered')+'.png'
        require(name in expected and name not in batch, 'Unknown or duplicate sheet '+file.name)
        batch[name] = file
    require(batch, 'Empty delivery')
    out.mkdir(parents=True)
    entries = []
    hashes = {d['visible_hash']: d['id'] for d in data['cells']}
    for name,file in batch.items():
        rows = expected[name]
        side = rows[0]['size'][0]
        with Image.open(file) as src:
            size = src.width
            require(src.format=='PNG' and src.n_frames==1 and size==src.height and side<=size<=MAX_SIDE,
                    'Expected square PNG at original size or enlarged')
            im = src.convert('RGBA')
            require(im.getchannel('A').getextrema()==(255,255), 'Flat keyed background required')
            im = im.convert('RGB')
        ratio = size/side
        # Fractional scale tie-breaking depends on the absolute pixel position.
        # Compare the whole lossless page before treating such samples as repeats.
        global_match = False
        if size % side:
            with Image.open(manifest.parent/'Sheets'/name) as original:
                model = original.convert('RGB').resize(im.size, NEAREST)
                global_match = not ImageChops.difference(im,model).getbbox()
                del model
        for d in rows:
            with Image.open(manifest.parent/'native'/(d['id']+'.png')) as orig:
                ref = rgba(orig)
            require(pixels(ref)==d['rgba_hash'], 'Native hash mismatch')
            rect = [round(x*ratio) for x in d['cell']]
            tile = im.crop(rect)
            candidate, info = split_cell(tile, d,
                                         ref,ratio,rect[:2],global_match)
            info.update(id=d['id'], filename=file.name, cell=rect, slot=d['slot'])
            if info['status']=='review':
                tile.save(out/(d['id']+'.raw.png'))
                if candidate:
                    # Exact swaps (including lookalike outlines). Approximate art still
                    # needs review even if its silhouette happens to match.
                    wh = [max(1,round(t/info['pixels_per_native'])) for t in candidate.size]
                    reduced = candidate.resize(wh,NEAREST)
                    match = hashes.get(pixels(rgba(reduced))) if reduced.getbbox() else None
                    if match and match != d['id']:
                        info['warnings'].append('possible reorder from '+match)
            if candidate is not None:
                candidate.save(out/(d['id']+'.png'))
            entries.append(info)
    report = dict(entries=entries, missing_sheets=sorted(set(expected)-set(batch)),
                  review=sum(x['status']=='review' for x in entries))
    write(out/'review.json',report)
    return report


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('mode',choices=['pack','split'])
    cli.add_argument('document',type=Path)
    cli.add_argument('input',type=Path)
    cli.add_argument('output',type=Path)
    args = cli.parse_args()
    if args.mode == 'pack':
        make_plan(json.loads(args.document.read_bytes()),args.input,args.output)
    else:
        result = split(args.document,args.input,args.output)
        print(len(result['entries']), 'cells,', result['review'], 'changed or flagged. No automatic approval.')
