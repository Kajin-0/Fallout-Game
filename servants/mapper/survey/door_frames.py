"""Append the local, reversible door and locker strips to a private kit index."""
import argparse
import base64
from io import BytesIO
import json
from pathlib import Path

from PIL import Image
from archive import Archive
from frames import image_at


def strips(dat, definitions):
    palette = bytes(min(255, round(x*255/63)) for x in dat.read('color.pal')[:768])
    result = {}
    for name, relative, keys, fps in definitions:
        raw = dat.read(f'art/{relative}.frm')
        _, _, _, count, rate = image_at(raw)
        if (count, rate) != (keys, fps):
            raise ValueError(f'Unexpected timing for {name}')
        images = []
        for i in range(count):
            (w, h), (ox, oy), pixels, _, _ = image_at(raw, 0, i)
            im = Image.frombytes('P', (w, h), pixels)
            images.append((ox - w//2, oy - h + 1, im))
        # Common foot origin. A leaf can change bounds as well as translation.
        left = min(x for x, _, _ in images)
        top = min(y for _, y, _ in images)
        width = max(x+im.width for x, _, im in images)-left
        height = max(y+im.height for _, y, im in images)-top
        sheet = Image.new('P', (width*count, height))
        sheet.putpalette(palette)
        for i, (x, y, im) in enumerate(images):
            sheet.paste(im, (width*i+x-left, y-top))
        out = BytesIO()
        sheet.save(out, format='PNG', transparency=0)
        result[name] = dict(x=left, y=top, count=count, rate=rate,
                            png=base64.b64encode(out.getvalue()).decode('ascii'))
    return result


def leaves(dat):
    return strips(dat, [(f'vcdoor{n:02d}', f'scenery/vcdoor{n:02d}', 8, 10) for n in range(1, 7)])


def fixtures(dat):
    # Different views of a similar cabinet are not interchangeable.
    return strips(dat, [('green-locker', 'items/locker1', 4, 10),
                        ('locker3', 'items/locker3', 4, 10),
                        ('locker4', 'items/locker4', 4, 10),
                        ('footlkr3', 'items/footlkr3', 4, 10),
                        ('frame', 'scenery/wdoor1', 7, 9)])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('master', type=Path)
    parser.add_argument('kit', type=Path)
    args = parser.parse_args()
    path = args.kit/'survey/index.json'
    index = json.loads(path.read_bytes())
    dat = Archive(args.master)
    index.update(leaves=leaves(dat), fixtures=fixtures(dat))
    path.write_text(json.dumps(index, separators=(',', ':'))+'\n', encoding='utf-8')
