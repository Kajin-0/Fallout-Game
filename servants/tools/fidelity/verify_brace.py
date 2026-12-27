"""Replay and compare private waist-class controls, certificates and plates.

Examine fixed feet during discharge only. The approach to the firing stance
is a step and is not a planted interval. Do not report these as gait scores.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from tracks import file_hash, load_takes, revision

SUITS = ('Vault', 'Combat', 'Metal', 'Leather', 'Jacket')
SHOTS = {'Single': (0,), 'Burst': (0, 2, 4), 'Flame': (0, 1, 2, 3)}


def check(accepted, controls, repeat, plates, geometry, actor):
    path = controls/actor
    for name in ('poses.npz', 'takes.json', 'manifest.json'):
        if file_hash(path/name) != file_hash(repeat/actor/name):
            raise ValueError((actor, name, 'non-identical reauthoring'))
    initial = load_takes(accepted/actor)
    current = load_takes(path)
    observed = json.loads((geometry/(actor+'.json')).read_bytes())['takes']
    out = {}
    for tag in ('Raise', *SHOTS, 'Lower'):
        key = 'heavy/' + tag
        prev, take = initial[key], current[key]
        page = plates/actor
        data = json.loads((page/('heavy-'+tag+'.json')).read_bytes())
        proof = observed[key]
        if data['partial'] or data['actor'] != actor or data['key'] != key:
            raise ValueError((actor, key, 'missing full bank'))
        if not (revision(take) == data['revision'] == proof['revision']):
            raise ValueError((actor, key, 'different control revisions'))
        if not (file_hash(page/data['atlas']['file']) == data['atlas']['sha256'] == proof['plate']):
            raise ValueError((actor, key, 'different atlas'))
        if (data['head_local'] > 1e-8 or data['head_raster'] > 1e-5 or data['minimum'] < -.005):
            raise ValueError((actor, key, 'identity or floor check'))
        if not len(take.pose) == len(data['frames']) == len(proof['frames']) == len(prev.pose):
            raise ValueError((actor, key, 'frame count'))
        for i, (old, new) in enumerate(zip(prev.meta, take.meta, strict=True)):
            if any(old.get(k) != new.get(k) for k in ('ms', 'event')):
                raise ValueError((actor, key, i, 'exposure or cue changed'))
            # arms.hold selects a wrist bias along the same cylindrical
            # socket. Verify grip roles and measured contact. The accepted
            # resting bank need not choose the same wrist angle.
            right, left = new['hands']
            if right.rstrip('+-') != 'trigger' or left not in ('wrap', 'fore', 'lift'):
                raise ValueError((actor, key, i, 'missing trigger or support grip'))
            if not {'grip', 'support', 'mount'} <= proof['frames'][i]['contact_mm'].keys():
                raise ValueError((actor, key, i, 'missing grip sample'))
            if len({v['view'] for v in data['frames'][i]}) != 6:
                raise ValueError((actor, key, i, 'missing view'))
            if proof['frames'][i]['crossing']:
                raise ValueError((actor, key, i, 'body or implement crossing'))
        worst = max(mm for f in proof['frames'] for mm in f['contact_mm'].values())
        if worst > 10:
            raise ValueError((actor, key, 'detached grip'))
        result = dict(poses=len(take.pose), revision=data['revision'], plate=proof['plate'],
                      face_local_m=data['head_local'], face_render_m=data['head_raster'],
                      minimum_m=data['minimum'], contact_mm=worst)
        if tag in SHOTS:
            events = tuple(i for i, row in enumerate(take.meta) if row.get('event'))
            if events != SHOTS[tag]:
                raise ValueError((actor, key, 'wrong event sequence'))
            if len({tuple(row['hands']) for row in take.meta}) != 1:
                raise ValueError((actor, key, 'regrip during discharge'))
            positions = take.pose[:, (14, 18)][:, :, :3, 3]
            if positions.shape != (len(take.pose), 2, 3):
                raise ValueError('Expected one left and right ankle at every exposure')
            drift = np.linalg.norm(positions[:, None] - positions[None], axis=-1).max()
            if drift > 1e-5:
                raise ValueError((actor, key, 'ankle moved during the shot'))
            result.update(ankle_span_mm=float(drift*1000), events=events)
        wrist = take.pose[:, (7, 11), :3, :3]
        delta = wrist[1:] @ wrist[:-1].swapaxes(-1, -2)
        cosine = (np.trace(delta, axis1=-2, axis2=-1) - 1)/2
        result['max_wrist_step_deg'] = np.degrees(np.arccos(np.clip(cosine, -1, 1))).max(axis=0).tolist()
        result['hands'] = [row['hands'] for row in take.meta]
        out[key] = result
    rest = current['heavy/Flame'].pose[0]
    for key, i in [('Raise', -1), ('Lower', 0), ('Flame', 2), ('Single', -1), ('Burst', -1)]:
        if not np.array_equal(current['heavy/'+key].pose[i], rest):
            raise ValueError((actor, key, i, 'loaded pose mismatch'))
    return out


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    for key in ('previous', 'controls', 'repeat', 'plates', 'geometry', 'report'):
        args.add_argument(key, type=Path)
    p = args.parse_args()
    results = {a: check(p.previous, p.controls, p.repeat, p.plates, p.geometry, a) for a in SUITS}
    with p.report.open('x') as f:
        json.dump(results, f, indent=2)
        f.write('\n')
    print(len(results), 'actors', sum(t['poses'] for a in results.values() for t in a.values()), 'exposures')
