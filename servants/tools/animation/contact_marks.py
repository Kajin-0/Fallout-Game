"""Paired, fixed-pivot body measurements on the two supplied art lanes."""
import argparse
import json
from collections import defaultdict
from pathlib import Path

import numpy as np

from banks_io import HEADINGS
from pick_audit import JOINT, views, summary
from review_io import Reader


def observations(db, folder):
    seen = set()
    for lane in ('low', 'high'):
        for line in (folder / f'reach-{lane}.txt').read_text().splitlines():
            if not line.strip() or line.lstrip().startswith('#'):
                continue
            actor, key, frame, direction, *items = line.split()
            i = int(frame)
            d = HEADINGS.index(direction)
            label = actor, key, lane, i, d
            if label in seen or not items or len(items) % 3:
                raise ValueError(line)
            seen.add(label)
            page, _, _, w, h, u, v, ppm = db.refs[actor][key][lane][i][d][:8]
            points = {}
            for t, x, y in zip(items[::3], items[1::3], items[2::3]):
                j = t.rstrip('?')
                if (j not in JOINT or j in points or not 0 <= float(x) < w
                        or not 0 <= float(y) < h):
                    raise ValueError(line)
                points[j] = ((np.array([float(x), float(y)]) - [u, v]) / ppm,
                             0.5 if t.endswith('?') else 1.)
            yield actor, key, lane, i, d, page, points


def standing(db, actor):
    if actor == 'Vault':
        return 1.72, 'Locked 64-pixel Vault registration'
    samples = []
    for row in db.refs[actor]['free/Idle']['low']:
        for c in row:
            if not c:
                continue
            image, _, _, scale = db.frame(c)
            box = image.getchannel('A').point(lambda x: 255 if x > 100 else 0).getbbox()
            if box:
                samples.append((box[3] - box[1]) / scale)
    if not samples:
        raise ValueError(actor)
    return float(np.median(samples)), f'Original idle median of {len(samples)} visible heights / calibrated ppm'


def paired(db, masters):
    samples = defaultdict(list)
    for a, k, lane, i, d, page, points in observations(db, masters / 'marks'):
        samples[a, k, lane].append((i, d, page, points))
    directions = views()
    for (a, k, lane), picks in samples.items():
        height, method = standing(db, a)
        stage, changed = (('reach-v3', 'spear/Drive') if k == 'spear/Thrust'
                          else ('supplement-6', 'pistol/Sleeve'))
        pair = dict(actor=a, lane=lane, pages=sorted({p for _, _, p, _ in picks}),
                    action=k, study_key=changed, H=height, calibration=method)
        for role, root, key in [('control', 'collection-5', k), ('study', stage, changed)]:
            with np.load(masters / root / a / 'poses.npz', allow_pickle=False) as data:
                poses = data[key]
            if len(poses) != len(db.refs[a][k][lane]):
                raise ValueError(f'{key} changed clock, no one-to-one pairing')
            rows = []
            sensitivity = defaultdict(list)
            for i, d, _, points in picks:
                projected = poses[i, :, :3, 3] @ directions[d].T
                errors = {}
                for name, (point, weight) in points.items():
                    delta = (projected[JOINT[name]] - point) * 100 / height
                    errors[name] = dict(confidence=weight, signed_pct=delta.tolist(),
                                        distance=float(np.linalg.norm(delta)))
                def score(tags):
                    weights = [errors[t]['confidence'] for t in tags]
                    return float(np.sqrt(np.average([errors[t]['distance'] ** 2 for t in tags],
                                                    weights=weights)))
                rows.append(dict(action=key, source=i, target=i, heading=HEADINGS[d], errors=errors,
                                 rms=score(errors)))
                # Test sensitivity to crossed-leg laterality and weak observations.
                # The primary statistic always includes the original complete set.
                for subset, tags in [('upper', [j for j in errors if j[0] in 'SEW']),
                                     ('certain', [j for j in errors if errors[j]['confidence'] == 1.])]:
                    if tags:
                        sensitivity[subset].append(score(tags))
            checks = {k: dict(views=len(v), median=float(np.median(v)),
                              p95=float(np.percentile(v, 95))) for k, v in sensitivity.items()}
            arms = {}
            for side in 'RL':
                for j in 'EW':
                    tag = j + side
                    visible = [r for r in rows if tag in r['errors']]
                    if visible:
                        err = [r['errors'][tag]['distance'] for r in visible]
                        arms[tag] = dict(n=len(err), median=float(np.median(err)),
                                         p95=float(np.percentile(err, 95)))
            pair[role] = dict(overall=summary(rows), arms=arms, sensitivity=checks, results=rows, stage=root,
                              directions={d:summary([r for r in rows if r['heading']==d])
                                          for d in HEADINGS})
        yield pair


def main():
    p = argparse.ArgumentParser()
    for name in ('inspector', 'masters', 'out'):
        p.add_argument(name, type=Path)
    args = p.parse_args()
    data = dict(method=('View-wise weighted projected RMS in % standing height at 22.5 degrees, '
                        'fixed registration, inferred headings. Ten possible joints. Confidence '
                        '0.5 for ambiguous centers, 1 otherwise. No unseen joints imputed. '
                        'Arm summaries are individual distances. Studies are review only.'),
                pairs=list(paired(Reader(args.inspector), args.masters)))
    args.out.write_text(json.dumps(data, indent=2, allow_nan=False) + '\n')
    for pair in data['pairs']:
        print(pair['actor'], pair['lane'], round(pair['H'], 4),
              [(r['cells'], r['visible'], round(r['median'], 3), round(r['p95'], 3))
               for r in (pair[k]['overall'] for k in ('control', 'study'))])


if __name__ == '__main__':
    main()
