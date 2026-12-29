"""Derive temporary road sprites from the three supplied character sheets.

The source rectangles are in sheet pixels. Normal blocks have six rows
starting NE. Corpse blocks have one row and six columns. Never include
any output of this module in the public source tree.
"""
import base64
from hashlib import sha256
from io import BytesIO
import json
import os
import zipfile

# suffix, digest of the uncompressed member, (x, y, cell width, height, keys)
SHEETS = {
    'Deathclaw': ('Adult Deathclaw.gif',
                  '943f2a5ba1b77c407fdebc0f3dd1f009c0c5d9bd814f590eac89ab44d2463355',
                  dict(idle=(0, 0, 107, 79, 10), walk=(0, 484, 108, 76, 8),
                       hit=(0, 1912, 107, 102, 6), attack=(0, 3006, 120, 117, 10),
                       down=(0, 4734, 90, 50, 1))),
    'Gecko': ('- Gecko.gif',
              '365da11a329487db1863fd7b9633bf3b60cebfadfa67e3ca804f5fbac8f3e303',
              dict(idle=(0, 0, 60, 50, 16), walk=(960, 0, 60, 51, 15),
                   run=(1740, 668, 65, 49, 11), dodge=(876, 322, 58, 50, 16),
                   rear=(2284, 322, 58, 50, 8), rise=(2004, 2760, 61, 52, 12),
                   hit=(1804, 322, 60, 50, 8), attack=(864, 668, 73, 56, 12),
                   fall=(2455, 668, 61, 49, 3), down=(2907, 2760, 61, 35, 1))),
    'PigRat': ('- Pig Rat.gif',
               '870dbe48d09e0cfdee32737fcbfe8369634f1ee3225de4264a6421daea480857',
               dict(idle=(0, 0, 36, 31, 9), walk=(324, 0, 52, 34, 8),
                    hit=(1028, 0, 36, 36, 5), attack=(1208, 0, 46, 41, 6),
                    down=(663, 425, 42, 27, 1)))
}


# The older inventories still require the original byte-for-byte layout.
RECOVERY = {
    'Deathclaw': dict(dodge=(0, 1452, 107, 75, 7), rear=(0, 2534, 107, 77, 6),
                      riseFront=(0, 3718, 119, 81, 8), rise=(0, 4214, 107, 85, 9),
                      downFront=(0, 4794, 121, 57, 1)),
    'Gecko': dict(fallFront=(2638, 668, 76, 42, 3), riseFront=(1104, 2760, 75, 50, 12),
                  downFront=(0, 3082, 76, 35, 1))
}


def private_bank(*,defence=False,recovery=False):
    from PIL import Image
    page = Image.new('RGBA', (2048, 3072 if recovery else 2048))
    left = top = row = 0
    bank = {}
    with zipfile.ZipFile(os.environ['GATE_CHARACTERS']) as z:
        for species, (suffix, expected, clips) in SHEETS.items():
            match, = [p for p in z.namelist() if p.startswith('characters/Old_Character/') and p.endswith(suffix)]
            data = z.read(match)
            if sha256(data).hexdigest() != expected:
                raise ValueError('Unexpected sheet for ' + species)
            sheet = Image.open(BytesIO(data))
            if sheet.mode != 'P' or sheet.getpalette()[:6] != [11, 0, 11, 255, 0, 255]:
                raise ValueError('Unexpected key colors for ' + species)
            if recovery:
                clips = {**clips, **RECOVERY.get(species, {})}
            bank[species] = {}
            for clip, (x, y, w, h, count) in clips.items():
                # Legacy C01 manifests must reproduce byte for byte.
                if not defence and species=='Gecko' and clip in ('rear','rise','dodge','run'):
                    continue
                keys = bank[species][clip] = []
                for d in range(6):
                    for i in range(count):
                        u, v = (x + w*d, y) if clip in ('down', 'downFront') else (x + w*i, y + h*d)
                        tile = sheet.crop((u, v, u+w, v+h))
                        mask = tile.point(lambda k: 0 if k < 2 else 255, mode='L')
                        box = mask.getbbox()
                        if not box or box[3] < h-1:
                            raise ValueError((species, clip, i, d, box))
                        # Fixed bottom registration. Exclude the magenta
                        # separator on the last row, leave a clear gutter.
                        a, b, c, bottom = box
                        tw, th = c-a, bottom-b
                        if left + tw + 2 > page.width:
                            top += row
                            left = row = 0
                        if top + th + 2 > page.height:
                            raise ValueError('Overflow')
                        page.paste(tile.convert('RGB').crop(box), (left+1, top+1), mask.crop(box))
                        keys.append([left+1, top+1, tw, th, w//2-a, th])
                        left += tw+2
                        row = max(row, th+2)
    out = BytesIO()
    page.crop((0, 0, page.width, top+row)).save(out, format='WEBP', lossless=True, method=3)
    return (b'\nroadFauna.install(' + json.dumps(bank, separators=(',', ':')).encode() +
            b',"data:image/webp;base64,' + base64.b64encode(out.getvalue()) + b'");\n')
