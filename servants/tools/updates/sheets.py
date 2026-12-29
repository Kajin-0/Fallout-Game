"""Compile private, original-resolution NPC strips for World Mapper.

originals.json contains metadata only. Entries are sheet SHA-256, registration
(or null for audited-only), clips. Each clip records the block number, x, y,
cell width and height, and number of poses per facing. One-key clips run
across the sheet. All other clips run across each of six rows. Never infer
a facing strip from the column count alone.
"""
from collections import Counter, defaultdict
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import argparse
import json
import zipfile

from PIL import Image

SOURCES = json.loads(Path(__file__).with_name('originals.json').read_text())
ORDER = ['NE', 'E', 'SE', 'SW', 'W', 'NW']
# Estimated contact (zero-based). These cue only the visual sampler.
STRIKE = {102: 3, 104: 5, 108: 3, 110: 4, 111: 5, 112: 4, 113: 5, 114: 5,
          117: 4, 118: 4, 122: 3}
CONTACT = {'Throw': 5, 'Slash': 5, 'Thrust': 4, 'Swing': 5, 'Kick': 6,
           'Shot3': 0, 'Burst': 0, 'Flame': 0, 'Launch': 2}
FEET = {102: 9, 104: 4, 108: 6, 110: 4, 111: 10, 112: 6, 113: 6, 114: 6,
        117: 4, 118: 5, 122: 7, 109: 8, 121: 8}


def sources(archive):
    names = [n for n in archive.namelist() if n.startswith('characters/Old_Character/')
             and n.lower().endswith('.gif')]
    expected = Counter(v[0] for v in SOURCES.values())
    files = defaultdict(list)
    for path in names:
        files[sha256(archive.read(path)).hexdigest()].append(path)
    actual = Counter({h: len(v) for h, v in files.items()})
    if expected != actual:
        missing = [k for k, v in SOURCES.items() if v[0] in expected-actual]
        raise ValueError(f'Originals mismatch. Missing or changed IDs {missing}, '
                         f'unexpected GIFs {sum((actual-expected).values())}')
    return {k: files[v[0]][0] for k, v in SOURCES.items()}


def anchor(tile, sid, name, d, mask):
    # The exporter centers each *ink rectangle*, including the projected
    # flame and shadow. Register the body before rounding to world pixels.
    w, h = tile.size
    if name.startswith('Down'):
        return w//2, round(h*.55)
    foot = FEET.get(sid, 5)
    sign = 1 if d < 3 else -1
    x = w//2
    if sid in (113, 114):
        x += sign*(8 if d in (1, 4) else 4)
    if name.endswith('/Flame'):
        if sid == 113:
            # Violet scales and tail, excluding flame and drifting smoke.
            body = tile.point(mask['scales'], mode='L').getbbox()
            if not body:
                raise ValueError('Fire gecko without a tail')
            l, _, r, b = body
            return (l+r)//2 + sign*(8 if d in (1, 4) else 4), b-foot
        # Forward muzzle and projected fire shadow extend beyond the
        # monster's feet in the two southern rows.
        l, _, r, b = tile.point(mask['boots'], mode='L').getbbox()
        return (l+r)//2, b-foot
    if sid == 118 or (sid == 112 and name == 'Punch'):
        # Keep the roots or foot on the same hex during the long lash.
        body = tile.point(mask['root' if sid == 118 else 'ground'], mode='L').getbbox()
        if body:
            l, _, r, b = body
            return (l+r)//2, b-foot
    if sid not in (102, 104, 108, 110, 111, 112, 113, 114, 117, 122) and (
            '/' in name or name in ('Punch', 'Kick', 'Throw')):
        # Balance armed poses around the boots, excluding the cast shadow.
        strip = tile.crop((0, max(0, h-11), w, h))
        boots = strip.point(mask['lit'], mode='L').getbbox()
        if boots:
            x = (boots[0]+boots[2])//2
    return x, h-foot


def masks(sheet):
    palette = sheet.getpalette()
    palette += [0]*(768-len(palette))
    if sheet.mode != 'P' or palette[:6] != [11, 0, 11, 255, 0, 255]:
        raise ValueError('Unexpected palette or key colors')
    def select(test):
        return [255 if i >= 6 and test(*palette[i:i+3]) else 0
                for i in range(0, len(palette), 3)]
    return dict(ink=select(lambda r, g, b: True),
                scales=select(lambda r, g, b: b > r+12 and b > g+8),
                boots=select(lambda r, g, b: (r, g, b) in ((61, 32, 54), (36, 32, 36))),
                ground=select(lambda r, g, b: (r, g, b) == (36, 32, 36)),
                root=select(lambda r, g, b: r > g+25 and g > b+20),
                lit=select(lambda r, g, b: max(r, g, b) > 49))


class Atlas:
    def __init__(self, out, stem):
        self.out, self.stem = out, stem
        self.pages = []
        self.cells = {}
        self.new()

    def new(self):
        self.image = Image.new('RGBA', (2048, 2048))
        self.x = self.y = self.row = 0
        self.right = 0

    def flush(self):
        if self.row:
            name = f'{self.stem}-{len(self.pages)}.webp'
            page = self.image.crop((0, 0, self.right, self.y+self.row))
            page.save(self.out/name, lossless=True, method=3)
            with Image.open(self.out/name) as check:
                if check.convert('RGBA').tobytes() != page.tobytes():
                    raise ValueError('Lossy page '+name)
            self.pages.append(name)

    def add(self, tile, ox, oy, alpha):
        w, h = tile.size
        key = w, h, sha256(tile.tobytes()).digest()
        if key not in self.cells:
            if self.x+w+2 > self.image.width:
                self.y += self.row
                self.x = self.row = 0
            if self.y+h+2 > self.image.height:
                self.flush()
                self.new()
            self.cells[key] = [len(self.pages), self.x+1, self.y+1, w, h]
            self.image.paste(tile.convert('RGB'), (self.x+1, self.y+1), alpha)
            self.x += w+2
            self.right = max(self.right, self.x)
            self.row = max(self.row, h+2)
        return self.cells[key]+[ox, oy]


def compile_actor(sheet, sid, skin, blocks, out):
    mask = masks(sheet)
    groups = defaultdict(dict)
    for name, rect in blocks.items():
        group, _, clip = name.rpartition('/')
        groups[group or 'Body'][clip] = rect
    manifest = dict(id=sid, order=ORDER, groups={})
    for group, clips in groups.items():
        atlas = Atlas(out, f'{sid}-{group}')
        entries = {}
        for clip, (block, x, y, w, h, count) in clips.items():
            frames = []
            name = group+'/'+clip if group != 'Body' else clip
            for d in range(6):
                for i in range(count):
                    u, v = (x+w*d, y) if count == 1 else (x+w*i, y+h*d)
                    if u+w > sheet.width or v+h > sheet.height:
                        raise ValueError((sid, block, 'outside source'))
                    raw = sheet.crop((u, v, u+w, v+h))
                    alpha = raw.point(mask['ink'], mode='L')
                    box = alpha.getbbox()
                    if not box:
                        raise ValueError((sid, block, d, i, 'blank'))
                    tile = raw.crop(box)
                    pivot = anchor(tile, sid, name, d, mask)
                    frames.append(atlas.add(tile, *pivot, alpha.crop(box)))
            cue = STRIKE.get(sid, 5) if clip == 'Punch' else CONTACT.get(clip)
            if sid == 113 and clip == 'Flame':
                cue = 7
            entries[clip] = [block, count, min(cue, count-1) if cue is not None else None, frames]
        atlas.flush()
        manifest['groups'][group] = dict(pages=atlas.pages, clips=entries)
    (out/(skin+'.json')).write_text(json.dumps(manifest, separators=(',', ':'))+'\n')
    return manifest


def build(path, out, ids=()):
    if out.resolve().is_relative_to(Path(__file__).resolve().parents[3]):
        raise ValueError('Choose a private destination outside the repository')
    with zipfile.ZipFile(path) as archive:
        files = sources(archive)
        out.mkdir(parents=True, exist_ok=True)
        for k, (digest, skin, blocks) in SOURCES.items():
            if not skin or ids and int(k) not in ids:
                continue
            with Image.open(BytesIO(archive.read(files[k]))) as sheet:
                if sheet.n_frames != 1:
                    raise ValueError(f'Multi-frame source {k}')
                m = compile_actor(sheet, int(k), skin, blocks, out)
                print(k, skin, len(blocks), sum(len(a['pages']) for a in m['groups'].values()), flush=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive', type=Path)
    p.add_argument('out', type=Path)
    p.add_argument('ids', type=int, nargs='*')
    args = p.parse_args()
    build(args.archive, args.out, args.ids)
