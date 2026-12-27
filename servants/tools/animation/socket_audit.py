"""Compare world-space prop sockets to the actual registered game markers.

Read the accepted motion controls and the final presentation route. Evaluate
art at its supplied pivot. Never center a flash, fit a head or move a root.
"""
import argparse
import json
from collections import defaultdict
from pathlib import Path

import numpy as np

from banks_io import Runtime, HEADINGS, landing
from pick_audit import views


def read(p):
    return json.loads(p.read_text())


def bank(name):
    if name == 'T51b':
        return 'heavy-v5'
    if name == 'Peasant':
        return 'actions-v5'
    return 'collection-5'


def nearby(game, cell, x, y):
    """Distance in the engine's registration units to actual glow pixels."""
    page, u, v, w, h, ox, oy, factor = cell
    image = game.page(game.humanSheets[page]).crop((u,v,u+w,v+h))
    a = np.asarray(image.getchannel('A'))
    ys, xs = np.nonzero(a > 8)
    if not len(xs):
        raise ValueError('Empty light')
    xx = (xs + .5 - ox) * factor - x
    yy = (ys + .5 - oy) * factor - y
    return float(np.hypot(xx, yy).min())


def summary(rows, field):
    valid = [r for r in rows if field in r]
    if not valid:
        return dict(n=0)
    values = np.array([r[field] for r in valid])
    i = int(np.argmax(values))
    r = valid[i]
    return dict(n=len(valid), median=float(np.median(values)), p95=float(np.percentile(values,95)),
                maximum=float(values[i]), worst=[r['key'],r['i'],r['heading']])


def audit(game, masters, name):
    t = read(masters / bank(name) / name / 'takes.json')
    ppm = 123 if name == 'T51b' else 127.5
    gain = (1 if name=='T51b' else .94) / 232.5
    lights = game.humanLayers[name]['lights']
    records = []
    skipped = defaultdict(int)
    phases = set()
    for k, frames in game.humanFrames[name].items():
        if k.split('/')[0] not in ('pistol','huntingRifle','smg10','spear'):
            continue
        joint = 'tip' if k.startswith('spear/') else 'muzzle'
        for i, row in enumerate(frames):
            key, j = landing(name,k,i)
            pose = f'{key}:{j}'
            src = game.humanFrames[name][key][j]
            if key not in t:
                skipped['no control'] += 6
                continue
            control = t[key]['meta'][j]
            points = control.get('points',{})
            cams = views(control.get('elevation',22.5))
            for d in range(6):
                if not src[d] or len(src[d]) < 9:
                    skipped['no runtime point'] += 1
                    continue
                if joint not in points:
                    skipped['no recorded prop point'] += 1
                    continue
                marker = np.asarray(src[d][7:9])
                measured = np.asarray(points[joint]) @ cams[d].T * ppm
                error = float(np.linalg.norm(measured-marker))
                event = pose in lights
                launch = k=='spear/Throw' and i==4
                record = dict(key=k,i=i,heading=HEADINGS[d],display=pose,point=joint,
                              marker=marker.tolist(),projected=measured.tolist(),delta=error,
                              px148=error*gain*148,px214=error*gain*214,launch=launch,flash=event)
                if event:
                    layer = lights[pose][d]
                    if not layer:
                        raise ValueError('Unresolved firing layer')
                    gap = nearby(game, layer, *marker)
                    record.update(light_gap=gap,light_px148=gap*gain*148,light_px214=gap*gain*214)
                    phases.add(pose)
                if joint=='tip' and len(src[d])>=11 and 'butt' in points:
                    rear=np.asarray(points['butt']) @ cams[d].T * ppm
                    record['rear_delta']=float(np.linalg.norm(rear-src[d][9:11]))
                records.append(record)
    firing = [r for r in records if r['flash']]
    release = [r for r in records if r['launch']]
    expected = {k for k in lights if k.split('/')[0] in ('pistol','smg10','huntingRifle')}
    if phases != expected or len(release)!=6 or len(firing)!=6*len(expected):
        raise ValueError((name,expected-phases,len(release),len(firing)))
    highlights = [r for r in records if r['flash'] or r['launch']]
    return dict(actor=name,stage=bank(name),ppm=ppm,skipped=dict(skipped),
                all_markers=summary(records,'delta'),all_px214=summary(records,'px214'),
                spear_butt=summary(records,'rear_delta'),flash_px214=summary(firing,'px214'),
                launch_px214=summary(release,'px214'),glow_px214=summary(firing,'light_px214'),
                by_pose={p:summary([r for r in highlights if r['display']==p],'px214')
                         for p in sorted({r['display'] for r in highlights})},
                by_direction={d:summary([r for r in highlights if r['heading']==d],'px214') for d in HEADINGS},
                records=records)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for k in ('game','masters','dest'):
        parser.add_argument(k,type=Path)
    args=parser.parse_args()
    game=Runtime(args.game)
    args.dest.mkdir(parents=True,exist_ok=True)
    results={}
    for actor in ('Vault','Combat','Metal','Leather','Jacket','Peasant','T51b'):
        doc=audit(game,args.masters,actor)
        (args.dest/(actor+'.json')).write_text(json.dumps(doc,separators=(',',':'),allow_nan=False)+'\n')
        del doc['records']
        results[actor]=doc
        print(actor,doc['all_markers']['n'],doc['flash_px214']['n'],
              [round(doc[k]['maximum'],5) for k in ('all_px214','flash_px214','launch_px214','glow_px214')],flush=True)
    out=dict(method='Compare pre-registered world controls to the shipped frame-table muzzle or tip, '
                    'including the suit-specific final rifle presentation. No screen translation. Pixel '
                    'errors at game sizes 148 and 214. Glow distances to alpha > 8 pixel centers on '
                    'registered flash layers. No claim that this is an independent reference annotation '
                    'or proof of finger contact. Excludes alternate weapon aliases.',
             actors=results)
    (args.dest/'index.json').write_text(json.dumps(out,indent=1,allow_nan=False)+'\n')
