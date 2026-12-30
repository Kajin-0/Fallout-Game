"""Validate reviewed high resolution textures into a NEW private kit overlay."""
import argparse
import base64
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageStat


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(im):
    return sha256(im.tobytes()).hexdigest()


def align(source, candidate, scale, origin, count):
    """Origin of the whole source canvas in replacement pixels, before trimming."""
    require(type(scale) is int and scale in (1, 2, 4, 8), 'unsupported resolution')
    require(len(origin) == 2 and all(type(v) is int for v in origin), 'missing integer origin')
    w, h = source.size
    require(count > 0 and w % count == 0, 'incomplete animation')
    x, y = origin
    size = w * scale, h * scale
    require(max(size) <= 16384 and size[0]*size[1] <= 32000000, 'split the bank before importing')
    box = x, y, x + size[0], y + size[1]
    ink = candidate.getchannel('A').getbbox()
    require(ink and x <= ink[0] and y <= ink[1] and ink[2] <= box[2] and ink[3] <= box[3],
            'ink outside registered canvas')
    paint = candidate.crop(box)
    # Require the reviewed silhouette, down to holes and isolated pixels.
    # Check each key separately so a single bad latch cannot hide in a strip.
    small = paint.resize((w, h), Image.Resampling.BOX)
    require(small.getchannel('A').tobytes() == source.getchannel('A').tobytes(),
            'clipped, shifted or changed silhouette')
    for i in range(count):
        cell = i*w//count, 0, (i+1)*w//count, h
        mask = source.crop(cell).getchannel('A')
        if mask.getbbox():
            diff = ImageChops.difference(source.crop(cell).convert('RGB'), small.crop(cell).convert('RGB'))
            if max(ImageStat.Stat(diff, mask).rms) > 24:
                # BOX premultiplies RGBA. Dividing back by a near-zero
                # alpha can change edge colours even for an exact copy.
                # Only accept a byte-exact enlargement in that case.
                tile = paint.crop(tuple(scale * v for v in cell))
                exact = source.crop(cell).resize(tile.size, Image.Resampling.NEAREST)
                require(tile.tobytes() == exact.tobytes(), f'unverified subject at key {i}')
    return paint


def socket(piece):
    # Include the projected joint as well as the pixel identity. A recycled
    # texture with another lintel, axis or span is a different installation.
    return [piece.get(k) for k in ('layer','axis','span','opening','pivot','width','height','overhang')]


def validate_groups(rows):
    by_id = {r['kind'] + '/' + r['id']: r for r in rows}
    for r in rows:
        if 'members' not in r:
            continue
        members = r['members']
        require(isinstance(members, list) and 2 <= len(members) == len(set(members))
                and r['kind'] + '/' + r['id'] in members, 'incomplete assembly')
        for address in members:
            item = by_id.get(address)
            require(item and item.get('members') == members and item['scale'] == r['scale']
                    and item.get('socket'), 'missing or incompatible member ' + address)
            require(item['kind'] in ('frame', 'fixtures'), 'unsupported assembly member')
            if item['kind'] == 'fixtures':
                require('frame/' + item['id'] in members, 'missing fixture housing')


def install(kit, manifest, out):
    catalog = json.loads((kit/'catalog.json').read_bytes())
    index = json.loads((kit/'survey/index.json').read_bytes())
    pieces = catalog['pieces'] + json.loads((kit/'survey/pieces.json').read_bytes())
    rows = json.loads(manifest.read_text())
    require(rows and isinstance(rows, list), 'empty review')
    validate_groups(rows)
    result = catalog.setdefault('registeredPaint', {})
    files = {}
    for r in rows:
        key, kind = r['id'], r['kind']
        address = kind + '/' + key
        require(address not in result, 'duplicate registration '+address)
        matches = [p for p in pieces if p['id'] == key]
        if kind in ('leaves', 'fixtures'):
            data = index[kind][key]
            data_rate = data.get('rate')
            raw = base64.b64decode(data['png'], validate=True)
            view, count = [data['x'], data['y']], data['count']
            identity = sha256(raw).hexdigest()
        else:
            require(len(matches) == 1, 'missing or ambiguous piece '+key)
            p, = matches
            if kind == 'frame':
                if 'members' in r and key in index.get('fixtures', {}):
                    require('fixtures/' + key in r['members'], 'missing moving strip')
                require(not p.get('survey'), 'use the catalog paint of a registered survey coat')
                view, count = p.get('orientation'), 1
                raw = (kit/p['art']).read_bytes()
                identity = p['rgbaSHA256']
            else:
                require(kind == 'cycle', 'unknown registration')
                view, count = p['loop']['art'], p['loop']['count']
                raw = (kit/view).read_bytes()
                identity = sha256(raw).hexdigest()
        source = Image.open(BytesIO(raw)).convert('RGBA')
        require(digest(source) == r['source'] and view == r['view'] and count == r['keys'],
                'wrong source, orientation or key count for '+address)
        if kind == 'frame':
            require(identity == r['source'] and list(source.size) == p['pixels'], 'stale catalog')
        data = (manifest.parent/r['file']).read_bytes()
        require(sha256(data).hexdigest() == r['approved'], 'unreviewed file '+address)
        image = Image.open(BytesIO(data))
        require(image.format == 'PNG' and not image.is_animated, 'expected one PNG sheet')
        candidate = image.convert('RGBA')
        if r['origin'] == 'auto':
            # For a reviewed upscale, locate the whole old canvas inside
            # new transparent padding. Never normalize the artwork itself.
            # align() still checks every alpha sample, colour and frame.
            from silhouette_fit import check_replacement
            fit = check_replacement(source, candidate, (0, 0), r['source'], digest(source))
            require(r['scale'] in (1, 2, 4, 8) and abs(fit['unit']*r['scale']-1) < 1e-6,
                    'replacement density changed')
            r['origin'] = [round(-v*r['scale']) for v in fit['shift']]
        output = align(source, candidate, r['scale'], r['origin'], count)
        stream = BytesIO()
        output.save(stream, format='PNG')
        payload = stream.getvalue()
        token = sha256(payload).hexdigest()
        files[token] = payload
        result[address] = dict(id=key, kind=kind, view=view, identity=identity, keys=count,
                               scale=r['scale'], hash=token, approved=r['approved'], origin=r['origin'])
        if 'members' in r:
            joint = socket(p) if kind == 'frame' else [*view, data_rate]
            require(r['socket'] == joint, 'changed attachment on ' + address)
            result[address].update(socket=joint, members=r['members'], canvas=list(output.size))
    out.mkdir(mode=0o700)
    (out/'art').mkdir()
    for name, data in files.items():
        (out/'art'/(name+'.png')).write_bytes(data)
    (out/'catalog.json').write_text(json.dumps(catalog, separators=(',', ':')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('kit', 'manifest', 'out'):
        parser.add_argument(arg, type=Path)
    opts = parser.parse_args()
    install(opts.kit, opts.manifest, opts.out)
