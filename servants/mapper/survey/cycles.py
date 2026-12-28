"""Register reviewed ambient strips without interpreting any map scripts.

The private list names looping props with a stable pivot. Never guess a
loop from the frame count. Most such objects are switches or containers.
"""
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image

from archive import Archive
from frames import image_at


def attach(archive, target, records, selection):
    source = json.loads((records / 'frames.json').read_text())
    pieces = json.loads((target / 'pieces.json').read_text())
    choice = json.loads(selection.read_text())
    palette = bytes(min(255, round(x*255/63)) for x in archive.read('color.pal')[:768])
    dest = target / 'cycles'
    dest.mkdir(exist_ok=True)
    used = set()
    for piece in pieces:
        name = piece['id']
        piece.pop('loop', None)
        if name not in choice:
            continue
        row, rule = source[name], choice[name]
        if piece['layer'] != 'props' or row['source'] != rule['path'] or row['frame'] != 0:
            raise ValueError('Review registration for ' + name)
        raw = archive.read(row['source'])
        n, fps = row['frames'], row['rate']
        w, h = row['pixels']
        if not (2 <= n <= 24 and 1 <= fps <= 12 and w*n <= 4096 and h <= 512):
            raise ValueError('Unreviewed size or speed for ' + name)
        painted = bool(piece.get('registration') or piece.get('extra'))
        strip = Image.new('P', (w*n, h))
        strip.putpalette(palette)
        frames = set()
        for i in range(n):
            size, anchor, ink, count, rate = image_at(raw, row['rotation'], i)
            if (size, anchor, count, rate) != ((w,h), tuple(row['origin']), n, fps):
                raise ValueError('Moving anchor for ' + name)
            frames.add(ink)
            if not i:
                first = ink
            # Leave the entire approved finish alone except for the
            # pixels that actually change on an illuminated instrument.
            if painted:
                if any(bool(a) != bool(b) for a,b in zip(ink, first)):
                    raise ValueError('Changing silhouette on a painted part ' + name)
                ink = bytes(a if a != b else 0 for a,b in zip(ink, first))
            strip.paste(Image.frombytes('P', size, ink), (w*i, 0))
        if len(frames) < 2:
            raise ValueError('Static sequence ' + name)
        key = sha256(strip.tobytes()+palette+str(strip.size).encode()).hexdigest()[:24]+'.png'
        strip.save(dest / key, transparency=0)
        piece['loop'] = dict(art='survey/cycles/'+key, count=n, rate=fps, overlay=painted)
        if rule.get('off'):
            piece['loop']['outage'] = rule['off']
        used.add(name)
    if set(choice) != used:
        raise ValueError('Unresolved fixture in selection')
    (target/'pieces.json').write_text(json.dumps(pieces, separators=(',',':'), ensure_ascii=False))
    print(len(used), 'reviewed sequences')


if __name__ == '__main__':
    import sys
    dat, survey, records, selection = map(Path, sys.argv[1:])
    attach(Archive(dat), survey, records, selection)
