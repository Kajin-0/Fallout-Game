"""Derive survey-only exit geometry and coastal limits in the private kit."""
from functools import lru_cache
from pathlib import Path
import re

from frames import image_at


@lru_cache(None)
def profile(dat, fid, turn, frame):
    # Measure the outer rim, filling just the checkerboard holes. Preserve
    # the direction-specific origin and inclusive bottom of the sprite.
    (w, h), (x, y), buf, *_ = image_at(dat.read(dat.art(fid)), turn, frame)
    x -= w//2
    y += 1-h
    rim = []
    for j in range(0,h,2):
        active = [i % w for i,v in enumerate(buf[j*w:(j+2)*w]) if v]
        if active:
            for u in [x+min(active), x+max(active)+1]:
                rim.extend([(u,y+j), (u,y+min(h,j+2))])
    def side(points):
        result = []
        for a,b in points:
            while len(result)>1:
                i,j = result[-2]
                m,n = result[-1]
                if (m-i)*(b-j) > (n-j)*(a-i):
                    break
                result.pop()
            result.append((a,b))
        return result[:-1]
    points = sorted(set(rim))
    return side(points)+side(reversed(points))


def encounter_metadata(dat, key, floor, square_cells):
    name = Path(key).stem.lower()
    if not re.fullmatch(r'(desert[1-9]|desrt1[012]|mountn[1-6]|cave[0-5]|city[1-8]|coast([1-9]|1[012]))', name):
        return {}
    outlines, marks = {}, []
    for obj in floor['objects']:
        if not 0x5000010 <= obj['pid'] <= 0x5000017 or obj['detail'][0] >= 0:
            continue
        fid = obj['fid']
        if fid & 4095 < 33:
            fid += 16
        shape = (fid & 4095) - 33
        if not 0 <= shape < 8:
            raise ValueError('Unexpected edge art')
        outlines[shape] = profile(dat, fid, obj['dir'], obj['frame'])
        marks.append([obj['hex'],shape,obj['dx'],obj['dy']])
    if not marks:
        return {}
    out = dict(band=dict(marks=marks, outlines=outlines))
    if name.startswith('coast'):
        # The foamy bank is walkable where the original blocking pins allow
        # it. Open sea beyond the breakers is never a spare party position.
        water = []
        for index, t in enumerate(floor['tiles']):
            k = t & 4095
            if k>1 and Path(dat.art(4<<24|k)).stem.lower() in ('shore08','shore09','shore10'):
                water.extend(square_cells(99-index%100, index//100))
        out['water'] = water
    return out
