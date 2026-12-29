"""Extend the existing Brahmin body page without changing any existing cell."""
from io import BytesIO
import json
import zipfile

from PIL import Image

from sheets import sources, masks, anchor

# 102/7 wraps continuously over eleven columns. Each run begins at
# the corresponding back plate and ends at the corresponding standing
# pose. SE has an extra held key. Keep all 55 cells, including repeats.
EDGES = [0, 9, 18, 28, 37, 46, 55]


def herd(archive, originals):
    with zipfile.ZipFile(archive) as z:
        sheet = Image.open(BytesIO(z.read(sources(z)['102'])))
    mask = masks(sheet)
    info = 'Brahmin.json'
    manifest = json.loads((originals/info).read_bytes())
    body = manifest['groups']['Body']
    name, = body['pages']
    assert manifest['id'] == 102 and 'Rise' not in body['clips']
    prior = Image.open(originals/name).convert('RGBA')
    page = Image.new('RGBA', (prior.width, prior.height + 3*61))
    page.paste(prior)
    cells = []
    for d, (start, end) in enumerate(zip(EDGES, EDGES[1:])):
        for i in range(start, end):
            u, v = 75*(i % 11), 2436+59*(i//11)
            tile = sheet.crop((u, v, u+75, v+59))
            alpha = tile.point(mask['ink'], mode='L')
            rect = alpha.getbbox()
            assert rect and rect[3] >= 58
            tile, alpha = tile.crop(rect), alpha.crop(rect)
            x, y = 1+77*(i % 20), prior.height+1+61*(i//20)
            assert x+tile.width < page.width
            page.paste(tile.convert('RGB'), (x, y), alpha)
            pivot = anchor(tile, 102, 'Down' if i == start else 'Rise', d, mask)
            cells.append([0, x, y, *tile.size, *pivot])
    body['clips']['Rise'] = [7, 9, None, cells, EDGES]
    out = BytesIO()
    page.save(out, format='WEBP', lossless=True, method=3)
    assert Image.open(BytesIO(out.getvalue())).convert('RGBA').tobytes() == page.tobytes()
    return {name:out.getvalue(), info:(json.dumps(manifest, separators=(',', ':'))+'\n').encode()}
