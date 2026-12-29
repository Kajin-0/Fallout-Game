"""Review keyed JPEG or PNG returns against the original AR01 masks. Never modify a donor."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, ImageDraw
import numpy as np


def extract(image, cell, native, *, pinned=False):
    """Register the foreground to the original visible box, retaining the native pin."""
    n, k = cell['grid'], cell['slot'] - 1
    w, h = image.size
    if w != h or min(w, h) < 1024:
        raise ValueError('Expected square high resolution sheet')
    x, y = k % n, k // n
    box = tuple(round(v * w / n) for v in (x, y, x+1, y+1))
    rgb = np.asarray(image.crop(box).convert('RGB'), dtype=np.float32)
    bg = np.median(rgb[:12], axis=(0, 1))
    if np.linalg.norm(bg-cell['key']) > 24:
        raise ValueError('Changed background')
    # JPEG ringing and generated shadows on the cyan matte must not become opaque.
    dist = np.linalg.norm(rgb-bg, axis=2)
    mask = dist > 72
    # Exclude isolated JPEG noise and unrelated marks far outside the source.
    left, top, right, bottom = np.array(cell['visible'])*w/cell['size'][0] - np.array(box[:2]*2)
    yy, xx = np.ogrid[:mask.shape[0], :mask.shape[1]]
    mask &= (xx >= left-32) & (xx <= right+32) & (yy >= top-32) & (yy <= bottom+32)
    ys, xs = np.nonzero(mask & (mask.sum(0)[None,:] >= 3) & (mask.sum(1)[:,None] >= 3))
    if not len(xs):
        raise ValueError('Empty slot')
    l, t, r, b = int(xs.min()), int(ys.min()), int(xs.max()+1), int(ys.max()+1)
    if min(l, t, mask.shape[1]-r, mask.shape[0]-b) < 5:
        raise ValueError('Edge or cell bleed')
    bounds = native.getbbox()
    if not bounds or list(native.size) != cell['native']:
        raise ValueError('Bad native dimensions')
    u, v, a, z = bounds
    # Some mounted civic fixtures have a detached single pixel below the body.
    # Exclude it from alignment only. Retain its RGBA and the full canvas.
    rows = (np.asarray(native.getchannel('A')) > 0).sum(axis=1)
    if rows[z-1] == 1 and z-v > 6 and not rows[z-6:z-1].any():
        z = int(np.flatnonzero(rows[:z-1])[-1])+1
    if pinned:
        # A generator shadow or remote registration dot can bias detected bounds.
        # Pin to the full original sheet footprint, including any isolated pixel.
        if [w, h] != cell['size'] or list(bounds) != cell['trim']:
            raise ValueError('Changed sheet geometry')
        u, v, a, z = bounds
        l, t, r, b = (int(left), int(top), int(right), int(bottom))
        if (r-l, b-t) != ((a-u)*cell['scale'], (z-v)*cell['scale']):
            raise ValueError('Inconsistent sheet scale')
    # Estimate subpixel coverage and remove background spill before RGBA resampling.
    alpha = np.clip((dist-40)/105, 0, 1)
    col = bg + (rgb-bg)/np.maximum(.34, alpha[:, :, None])
    col = np.clip(col, 0, 255).astype('uint8')
    cut = Image.fromarray(col)
    cut.putalpha(Image.fromarray(np.round(alpha*255).astype('uint8')))
    size = tuple(i*3 for i in native.size)
    layer = Image.new('RGBA', size)
    layer.paste(cut.crop((l,t,r,b)).resize(((a-u)*3, (z-v)*3), Image.Resampling.LANCZOS), (3*u,3*v))
    ref = native.resize(size, Image.Resampling.NEAREST)
    orig = np.asarray(ref.getchannel('A')) > 0
    new = np.asarray(layer.getchannel('A')) > 90
    iou = float(np.sum(orig & new)/np.sum(orig | new))
    aspect = (r-l)*(z-v)/((b-t)*(a-u))
    # Same source-atop policy as Mapper. Retain native pixels where paint is missing.
    painted = Image.composite(layer.convert('RGB'), ref.convert('RGB'), layer.getchannel('A'))
    # Dark native cast shadows can be repainted as teal by the generator.
    rr, gg, bb = np.asarray(painted, dtype=float).transpose(2,0,1)
    shadow = (np.max(np.asarray(ref)[:,:,:3], axis=2) <= 16) & (gg-rr > 9) & (bb-rr > 9)
    if pinned:
        # Preserve cast shadows and omit cyan spill on non-cyan source material.
        source = np.asarray(ref, dtype=float)[:, :, :3]
        spill = ((gg-rr > 16) & (bb-rr > 16) &
                 (np.minimum(source[:,:,1],source[:,:,2])-source[:,:,0] < 12))
        shadow |= spill | ((source.max(axis=2) <= 16) & (gg-rr > 5) & (bb-rr > 5))
    painted.paste(ref.convert('RGB'), mask=Image.fromarray(shadow))
    painted.putalpha(ref.getchannel('A'))
    return painted, dict(iou=round(iou,4), aspect=round(aspect,4), box=[l,t,r,b])


def review(release, archive, out, pinned=False):
    cells = json.loads((release/'manifest.json').read_text())['cells']
    out.mkdir(exist_ok=False, parents=True)
    results = {}
    with ZipFile(archive) as z:
        entries = [p for p in z.infolist() if p.filename.lower().endswith(('.jpg','.jpeg','.png'))]
        names = {Path(p.filename).stem.removesuffix('_remastered').removesuffix('_R'):p for p in entries}
        if len(names) != len(entries) or set(names) != {Path(c['sheet']).stem for c in cells}:
            raise ValueError('Mismatched return set')
        cached = None
        for i, c in enumerate(cells):
            name, key = Path(c['sheet']).stem, c['id']
            if name != cached:
                with z.open(names[name]) as f:
                    page = Image.open(f)
                    if page.format not in ('PNG','JPEG') or getattr(page,'n_frames',1) != 1:
                        raise ValueError('Require static RGB sheets')
                    if page.convert('RGBA').getchannel('A').getextrema() != (255,255):
                        raise ValueError('Require the original key background')
                    img = page.convert('RGB')
                cached = name
            native = Image.open(release/'native'/(key+'.png')).convert('RGBA')
            if i%25 == 0:
                sheet = Image.new('RGB', (1250, 900), '#837e77')
                draw = ImageDraw.Draw(sheet)
            x, y = i%5*250, i%25//5*180
            try:
                paint, info = extract(img, c, native, pinned=pinned)
                paint.save(out/(key+'.png'))
                info['rgba'] = hashlib.sha256(paint.tobytes()).hexdigest()
            except ValueError as exc:
                info, paint = {'error': str(exc)}, native
            results[key] = info
            draw.text((x+4,y+2),key+' '+str(info.get('iou',info.get('error'))),fill='white')
            for j, piece in enumerate([native,paint]):
                target = piece.copy()
                factor = min(118/target.width,150/target.height)
                target = piece.resize(tuple(max(1,round(t*factor)) for t in target.size),
                                      Image.Resampling.LANCZOS if j else Image.Resampling.NEAREST)
                sheet.paste(target,(x+j*124+(124-target.width)//2,y+19+(154-target.height)//2),target)
            if (i+1)%25 == 0 or i+1==len(cells):
                sheet.save(out/('compare%d.jpg'%(i//25)),quality=94)
    (out/'review.json').write_text(json.dumps(results,indent=2))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    for arg in ('release','archive','out'):
        p.add_argument(arg,type=Path)
    p.add_argument("--pinned", action="store_true", help="Use unchanged source sheet coordinates")
    review(**vars(p.parse_args()))
