"""Build a separate registered catalog from reviewed, static sheet pairs."""
from pathlib import Path
import argparse
import hashlib
import json
import math
from PIL import Image


def inspect_image(path):
    with Image.open(path) as im:
        if im.format not in ('PNG', 'JPEG') or getattr(im, 'n_frames', 1) != 1:
            raise ValueError('Expected one PNG or JPEG')
        rgba = im.convert('RGBA')
        box = rgba.getchannel('A').getbbox()
        if not box:
            raise ValueError('Empty image')
        return list(im.size), list(box), hashlib.sha256(rgba.tobytes()).hexdigest()


def validate_candidate(original, candidate, expected):
    """A reviewed survey return stays inside the exact source frame."""
    size = tuple(v * 3 for v in original.size)
    if (candidate.size != size or hashlib.sha256(candidate.tobytes()).hexdigest() != expected
            or original.getchannel('A').resize(size, Image.Resampling.NEAREST).tobytes()
            != candidate.getchannel('A').tobytes()):
        raise ValueError('Changed source mask, frame or approval')
    return size


def record(kit, p, s, review):
    """Review pins the pair, accumulated FRM offset and decoded pixel hashes."""
    if (p['layer'] != 'props' or s['layer'] != 'props' or not s.get('survey')
            or p.get('loop') or s.get('loop')
            or not {'key-0', 'turn-0'}.issubset(s['tags'])):
        raise ValueError('Requires an independent static first-facing frame')
    key, align = s['registration']
    if (p['id'] != key or review['frm'] != s['projectArt']
            or s['id'] != review['alias'] or not review.get('evidence')):
        raise ValueError('Stale alias or incomplete review')
    size, visible, ink = inspect_image(kit/s['art'])
    pixels, bounds, paint = inspect_image(kit/p['art'])
    if (size != s['pixels'] or pixels != p['pixels'] or paint != p['rgbaSHA256']
            or paint != review['paint'] or ink != review['inkHash']):
        raise ValueError('Changed source or replacement. Review the pair again.')
    if (len(align) != 4 or not all(map(math.isfinite, align)) or min(align[2:]) <= 0
            or align != review['align']):
        raise ValueError('Changed sheet alignment')
    w, h = size
    x, y = review['offset']
    pin = [w//2-x, h-1-y]
    if any(abs(a*b-n) > 1e-5 for a, b, n in zip(s['pivot'], size, pin)):
        raise ValueError('Source pin disagrees with FRM')
    options = {}
    mount = review.get('mount')
    if mount is not None:
        contact = mount['contact']
        if (not mount.get('reason') or len(contact) != 2
                or not all(math.isfinite(t) and 0 <= t <= n for t, n in zip(contact, size))):
            raise ValueError('Unsupported source contact')
        options['mount'] = mount
    seats = review.get('seats', [])
    if seats:
        seen = set()
        for item in seats:
            location = (item['id'], item['x'], item['y'])
            if (not item['id'] or not item.get('reason') or location in seen
                    or not all(map(math.isfinite, location[1:]))):
                raise ValueError('Invalid placement exception')
            seen.add(location)
        options['seats'] = seats
    return dict(**options, version=1, id=key, frm=s['projectArt'], alias=s['id'], frame=0, turn=0,
                variant=p.get('orientation'), image=p['art'], ink=s['art'], paint=paint,
                inkHash=ink, size=size, visible=visible, pixels=pixels, bounds=bounds,
                native=[s['width']/(126/96), s['height']/(64/48)], pin=pin,
                offset=[x, y], align=align, catalogPivot=p['pivot'], crop=p.get('rect'),
                evidence=review['evidence'], optical=review.get('optical', False),
                control=review.get('control'))


def build(kit, reviews):
    catalog = json.loads((kit/'catalog.json').read_bytes())
    index = {s['id']: s for s in json.loads((kit/'survey/pieces.json').read_bytes())}
    parts = {p['id']: p for p in catalog['pieces']}
    for key, review in reviews.items():
        p = parts[key]
        p['frameFit'] = record(kit, p, index[review['alias']], review)
    return catalog


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    for arg in ['kit', 'reviews', 'output']:
        ap.add_argument(arg, type=Path)
    args = ap.parse_args()
    result = build(args.kit, json.loads(args.reviews.read_bytes()))
    with args.output.open('x', encoding='utf8') as f:
        json.dump(result, f, separators=(',', ':'), ensure_ascii=False)
