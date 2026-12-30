"""Make an install overlay for the registered WATRTANK view. No edits to inputs."""
from pathlib import Path
import hashlib
import json
import sys
from PIL import Image

before = '10880aa889b2a91544de7a9162e55eaebba6fe89b66bbef3e7abc8ecd8a80dbd'
after = '47ace131c2c0a52bb6890bcc79cf886a5d6ca91eebf1ea59cbd03ff51463c02d'
source = 'art/scenery/watrtank.frm'


def digest(image):
    return hashlib.sha256(image.tobytes()).hexdigest()


def restore(image, dat):
    # Only the sheet index at the bottom of this view is foreign. The
    # original shell covers part of its top edge. Recover this strip
    # from the same native frame, preserving the rest of the repaint.
    if digest(image) != before or image.size != (654, 360):
        raise ValueError('Unexpected tank paint. Inspect the new view first.')
    from frames import image_at
    size, offset, data, count, _ = image_at(dat.read(source), 0, 0)
    if tuple(size) != (218, 116) or tuple(offset) != (97, 34) or count != 1:
        raise ValueError('Unexpected native tank')
    frame = Image.frombytes('P', size, data)
    frame.putpalette(bytes(min(255, round(x*255/63)) for x in dat.read('color.pal')[:768]))
    frame.info['transparency'] = 0
    frame = frame.convert('RGBA').resize((654, 348), Image.Resampling.NEAREST)
    plate = Image.new('RGBA', image.size)
    plate.paste(frame, (0, -2))
    result = image.copy()
    strip = (93, 324, 168, 360)
    result.paste(plate.crop(strip), strip)
    return result


def make(kit, master, output):
    sys.path.insert(0, str(Path(__file__).resolve().parent / 'survey'))
    from archive import Archive
    catalog = json.loads((kit/'catalog.json').read_bytes())
    entry, = [p for p in catalog['pieces'] if p['id'] == 'cistern']
    if entry['art'] != 'art/cistern.png' or entry['thumb'] != 'thumb/cistern.png':
        raise ValueError('Unrecognized paths')
    im = Image.open(kit/entry['art']).convert('RGBA')
    if entry['rgbaSHA256'] != digest(im):
        raise ValueError('Catalog mismatch')
    if digest(im) == after and not entry.get('legacyIssue'):
        return
    result = restore(im, Archive(master))
    if digest(result) != after:
        raise ValueError('Repair checksum mismatch '+digest(result))
    entry['rgbaSHA256'] = after
    entry.pop('legacyIssue', None)
    entry['review'].append('native-base-repair')
    output.mkdir(parents=True, exist_ok=False)
    for folder in ('art', 'thumb'):
        (output/folder).mkdir()
    result.save(output/entry['art'])
    result.thumbnail((164, 128), Image.Resampling.LANCZOS)
    result.save(output/entry['thumb'])
    (output/'catalog.json').write_text(json.dumps(catalog, indent=2)+'\n')


if __name__ == '__main__':
    make(*map(Path, sys.argv[1:]))
