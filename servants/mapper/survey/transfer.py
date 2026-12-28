"""Apply an explicitly reviewed local print list without editing source pieces.

python3 transfer.py MASTER.DAT Map.zip KIT reviewed.json
Run on a staging copy. Assets, guide coordinates and approvals stay private.
"""
import argparse
from collections import defaultdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile
import numpy as np
from PIL import Image, ImageFilter, ImageOps, ImageChops

from archive import Archive
from correspond import original


def joint_mask(size, joins):
    """Ease mismatched page edges back into matching source paint.

    Each face identifies a neighbour in the original 80 x 36 diamond
    lattice. The ramp exists only on the nominated side of the tile.
    """
    y, x = np.mgrid[:size[1], :size[0]]
    x = (x+.5)*80/size[0]
    y = (y+.5)*36/size[1] - 12
    u = x/64 - y/48
    v = x/128 + y/32
    fade = np.ones_like(u)
    for du, dv in joins:
        if abs(du)+abs(dv) != 1:
            raise ValueError('Non-adjacent boundary')
        d = u if du else v
        if du+dv > 0:
            d = 1-d
        fade = np.minimum(fade, np.clip((d-.02)/.58,0,1))
    return Image.fromarray(np.rint(255*fade*fade*(3-2*fade)).astype('uint8'))


def finish(frame, crop, scale, guard=0, joins=()):
    """Paint the frame's original ink. Keep source at transparent cutouts.

    guard is a reviewed inset in *source* pixels for floor diamonds with
    printed guide rules. Joined panels must meet without that inset.
    """
    if scale not in (2, 3) or guard not in (0, 1, 2, 3):
        raise ValueError('Unexpected resolution or join guard')
    size = tuple(v*scale for v in frame.size)
    ink = frame.resize(size, Image.Resampling.NEAREST)
    alpha = ink.getchannel('A')
    paint = crop.convert('RGBA').resize(size, Image.Resampling.LANCZOS)
    if guard or joins:
        ink = frame.resize(size, Image.Resampling.BILINEAR)
        ink.putalpha(alpha)
    if joins:
        if frame.size != (80, 36):
            raise ValueError('Joint mask requires a source diamond')
        paint.putalpha(ImageChops.multiply(paint.getchannel('A'), joint_mask(size,joins)))
    if guard:
        inside = ImageOps.expand(frame.getchannel('A'), guard)
        inside = inside.filter(ImageFilter.MinFilter(guard*2+1))
        inside = ImageOps.crop(inside, guard).resize(size, Image.Resampling.BILINEAR)
        paint.putalpha(ImageChops.multiply(paint.getchannel('A'), inside))
    ink.alpha_composite(paint)
    ink.putalpha(alpha)
    ink.paste((0,0,0,0), mask=ImageOps.invert(alpha))
    return ink


def replace(path, data):
    with NamedTemporaryFile(dir=path.parent, delete=False) as stream:
        stream.write(data)
    Path(stream.name).replace(path)


def pack(bank, images, edge=1536):
    """Content-addressed lossless pages. Each slice is decoded before drawing."""
    output, unique = {}, {}
    slots = []
    x = y = line = 0

    def flush():
        page = Image.new('RGBA', (max(u+s.width for _, s, u, _ in slots), y+line))
        for key, image, u, v in slots:
            page.paste(image, (u,v))
        data = BytesIO()
        page.save(data, 'WEBP', lossless=True, exact=True, method=4)
        raw = data.getvalue()
        name = sha256(raw).hexdigest()[:24]+'.webp'
        decoded = Image.open(BytesIO(raw)).convert('RGBA')
        for key, image, u, v in slots:
            part = decoded.crop((u,v,u+image.width,v+image.height))
            if ImageChops.difference(part, image).getbbox(alpha_only=False):
                raise ValueError('Lossy atlas cut for '+key)
            output[key] = dict(sheet=[name, u, v], pixels=image.size)
        if not (bank/name).exists() or (bank/name).read_bytes() != raw:
            replace(bank/name, raw)
        slots.clear()

    for key in sorted(images, key=lambda k: (-images[k].height, k)):
        image = images[key]
        identity = image.size, sha256(image.tobytes()).digest()
        if identity in unique:
            continue
        unique[identity] = key
        w, h = image.size
        if max(w,h) > edge:
            raise ValueError('Oversize '+key)
        if x+w > edge:
            x, y, line = 0, y+line, 0
        if y+h > edge:
            flush()
            x = y = line = 0
        slots.append((key,image,x,y))
        x, line = x+w, max(line,h)
    if slots:
        flush()
    for key, image in images.items():
        if key not in output:
            output[key] = output[unique[image.size, sha256(image.tobytes()).digest()]]
    return output


def apply(dat, sheets, survey, manifest):
    records = {p['id']: p for p in json.loads((survey/'pieces.json').read_text())}
    index = json.loads((survey/'index.json').read_text())
    selected = defaultdict(list)
    for item in manifest['records']:
        if item['status'] == 'VERIFIED':
            selected[item['page']].append(item)
    images = {}
    for name, group in sorted(selected.items()):
        data = sheets.read(name)
        if sha256(data).hexdigest() != manifest['pages'][name]:
            raise ValueError('Changed sheet '+name)
        with Image.open(BytesIO(data)) as page:
            for item in group:
                key = item['id']
                p = records[key]
                frame = original(dat, p)
                if (key in images or p.get('loop') or p['projectArt'] != item['source']
                    or p['pixels'] != list(frame.size)
                    or sha256(frame.tobytes()).hexdigest() != item['ink']):
                    raise ValueError('Unexpected source '+key)
                x, y, r, b = item['rect']
                if not (0 <= x < r <= page.width and 0 <= y < b <= page.height):
                    raise ValueError('Clipped remaster '+key)
                scale = 2 if p['layer'] in ('terrain', 'roof') else 3
                image = finish(frame, page.crop(item['rect']), scale, item.get('guard',0), item.get('joins',()))
                if sha256(image.tobytes()).hexdigest() != item['result']:
                    raise ValueError('Unexpected cut '+key)
                images[key] = image
    if not images:
        raise ValueError('No reviewed cuts')
    prints = pack(survey/'banks', images)
    for key in manifest.get('restore',[]):
        if key in prints or not records[key].get('registration'):
            raise ValueError('Unexpected original override '+key)
        prints[key] = dict(original=True)
    index['vaultPrints'] = prints
    replace(survey/'index.json', json.dumps(index, separators=(',',':')).encode())
    print('Installed',len(images),'reviewed definitions in',len({
        v['sheet'][0] for v in prints.values() if 'sheet' in v}),'banks')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('dat', 'sheets', 'kit', 'approved'):
        parser.add_argument(arg,type=Path)
    a = parser.parse_args()
    with ZipFile(a.sheets) as sheets:
        apply(Archive(a.dat), sheets, a.kit/'survey', json.loads(a.approved.read_text()))
