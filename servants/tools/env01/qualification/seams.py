"""Supplementary boundary contrast, in original-pitch coordinates."""
import csv
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def masks(shape, origin, center, scale, phase, addresses):
    h, w = shape
    sx, sy = scale
    y, x = np.ogrid[:h, :w]
    x = ((x+.5-w/2-phase)/sx + center['x']-origin[0])*32/84
    y = ((y+.5-h/2-phase)/sy + center['y']-origin[1])*12/32
    u, v = (24*x-32*y)/1536, (12*x+48*y)/1536
    # Distance normal to an integer grid line in native pixels.
    du = np.abs(u-np.rint(u))*1536/40
    dv = np.abs(v-np.rint(v))*1536/np.hypot(12, 48)
    keys = np.array([list(map(int, a.split(','))) for a in addresses])
    lo = keys.min(0)
    bank = np.zeros(tuple(keys.max(0)-lo+3), bool)
    bank[tuple((keys-lo+1).T)] = True

    def inside(i, j):
        return bank[np.clip(i.astype(int)-lo[0]+1, 0, bank.shape[0]-1),
                    np.clip(j.astype(int)-lo[1]+1, 0, bank.shape[1]-1)]

    # Both ends editable, away from vertices and the outer image border.
    a, b = np.floor(u), np.floor(v)
    edge = ((du <= 1.5) & (dv >= 4) & inside(np.rint(u)-1, b) & inside(np.rint(u), b))
    edge |= ((dv <= 1.5) & (du >= 4) & inside(a, np.rint(v)-1) & inside(a, np.rint(v)))
    mid = (du >= 6) & (dv >= 6) & inside(a, b)
    for mask in (edge, mid):
        mask[[0, -1], :] = mask[:, [0, -1]] = False
    return edge, mid


def contrast(rgb):
    # Mean absolute first difference to four axial neighbours, RGB byte units.
    a = rgb.astype(np.float32)
    dx = np.abs(np.diff(a, axis=1)).sum(axis=2)
    dy = np.abs(np.diff(a, axis=0)).sum(axis=2)
    out = np.zeros(a.shape[:2], np.float32)
    out[:, 1:] += dx
    out[:, :-1] += dx
    out[1:] += dy
    out[:-1] += dy
    return out/12


def measure(folder, prior):
    def read(path):
        return json.loads(path.read_text())
    for r in read(folder/'manifest.json'):
        n = r['name']
        scene = read(folder/(n+'-before.json'))['maps'][0]
        z = read(prior/'checks'/(n+'.json'))['build']['sceneScale']
        for mode in ['native', 'play', 'shift']:
            def pixels(arm):
                return np.array(Image.open(folder/'ground'/f'{n}-{arm}-{mode}.png').convert('RGB'))
            before = pixels('saved')
            edge, mid = masks(before.shape[:2], scene['origin'], r['center'],
                              (32/84, 12/32) if mode == 'native' else (z, z),
                              .5 if mode == 'shift' else 0, scene['landscapeInput']['paint'])
            assert edge.any() and mid.any() and not (edge & mid).any()
            row = dict(name=n, mode=mode, edge_pixels=int(edge.sum()), interior_pixels=int(mid.sum()))
            for arm in ['ink', 'saved', 'finish', 'result']:
                frame = pixels(arm)
                d = contrast(frame)
                row[arm+'_edge'] = float(d[edge].mean())
                row[arm+'_interior'] = float(d[mid].mean())
                row[arm+'_ratio'] = row[arm+'_edge']/row[arm+'_interior']
                if arm == 'finish':
                    row['interior_identical_fraction'] = float((frame[mid] == before[mid]).all(axis=1).mean())
            yield row


if __name__ == '__main__':
    rows = list(measure(*map(Path, sys.argv[1:3])))
    with open(sys.argv[3], 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)
