"""Score observed body landmarks in the registered offline comparison.

Only actual in-game draws at the same instant enter each pair. The reference
exposures are inferred from the event and row order, not measured durations.
Use an exact event where one starts a source exposure, midpoint otherwise.
No pose search, ICP, recentering, substitution of a study, or facial picks.
"""
from collections import defaultdict
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import argparse
import json
import numpy as np
from PIL import Image
from review_bank import HEADINGS, normalized
from pick_audit import JOINT, views
from registered_views import alpha_mask, iou

H = 1.72


def observations(prior, extra):
    def records(path):
        for i, line in enumerate(path.read_text().splitlines(), 1):
            if line.strip() and not line.lstrip().startswith('#'):
                yield path.name, i, line.split()

    for path, n, row in records(prior/'vault-142.txt'):
        k, i, d, *data = row
        if k == 'knife/Thrust':
            yield path, n, 'ripper-single', 'low', 34, int(i), d, data
    for kind in ('low', 'high'):
        for path, n, row in records(prior/('reach-'+kind+'.txt')):
            who, k, i, d, *data = row
            if who == 'Vault' and k == 'spear/Thrust':
                yield path, n, 'spear-single', kind, 56, int(i), d, data
    for path, n, row in records(extra):
        label, kind, block, i, d, *data = row
        yield path, n, label, kind, int(block), int(i), d, data


def picks(data, image):
    tile, x, y, ppm = image
    if not data or len(data) % 3:
        raise ValueError(data)
    joints = {}
    for tag, a, b in zip(data[::3], data[1::3], data[2::3]):
        weight = .5 if tag.endswith('?') else 1.
        joint = tag.rstrip('?')
        xy = np.array([float(a), float(b)])
        if joint in joints or joint not in JOINT or not ((xy >= 0) & (xy < tile.size)).all():
            raise ValueError((tag, xy, tile.size))
        joints[joint] = dict(xy=xy.tolist(), screen=((xy-[x,y])/ppm).tolist(), weight=weight)
    return joints


def summarize(cases):
    out = dict(cells=len(cases), visible=sum(len(c['marks']) for c in cases))
    out['omitted'] = len(cases)*len(JOINT)-out['visible']
    out['weak'] = sum(v['weight'] < 1 for c in cases for v in c['marks'].values())
    for lane in ('before', 'after'):
        stats = out[lane] = {}
        for k in ('rmsHeightPct', 'rawAlphaIoU'):
            scores = [c[lane][k] for c in cases]
            index = int(np.argmin(scores) if k == 'rawAlphaIoU' else np.argmax(scores))
            stats[k] = dict(p50=float(np.median(scores)), p95=float(np.percentile(scores,95)),
                            worst=scores[index], cell=cases[index]['cell'])
    return out


def evaluate(args):
    book = args.comparison/'Book.js'
    meta = json.loads(book.read_text().split('=',1)[1].split(';\n')[0])
    table = {r['key']: r['source'] for r in json.loads(args.table.read_text())
             if r['actor'] == 'Vault'}

    @lru_cache(6)
    def page(i):
        return Image.open(args.comparison/meta['images'][i]).convert('RGBA')

    def image(index):
        p, x, y, w, h, ox, oy, ppm = meta['regions'][index]
        return page(p).crop((x,y,x+w,y+h)), ox, oy, ppm

    @lru_cache(64)
    def clip(name, k):
        root = args.accepted if name == 'accepted' else args.table.parent/name
        with np.load(root/'Vault'/'poses.npz', allow_pickle=False) as library:
            return library[k]

    def mask(cell, nearest=False):
        return alpha_mask(cell, origin=(390,530), size=(780,870), nearest=nearest)

    directions = views()
    groups = defaultdict(list)
    all_rows = {}
    missing = []
    pose_sources = {}
    for path, line, label, kind, block, i, d, data in observations(args.marks, args.extra):
        identity = f'{label}/{kind}/{block}/{i}/{d}'
        if identity in all_rows or kind not in ('low', 'high'):
            raise ValueError(identity)
        row = HEADINGS.index(d)
        view = meta['actions'][label]['views']['Vault'][row]
        j, ref = next((j,x) for j,x in enumerate(view['source']) if x[1:3] == [block,i])
        start = ref[0]
        end = (view['source'][j+1][0] if j+1 < len(view['source']) else view['span'])
        event = any(abs(t-start) < .001 for t,_ in view['events'])
        t = start if event else (start+end)*.5
        index = ref[3 if kind == 'low' else 4]
        if index is None:
            missing.append([identity,'unavailable source'])
            continue
        source = image(index)
        expected = mask(source,kind=='low')
        marks = picks(data,source)
        result = dict(cell=identity, marksFile=path, line=line, ms=t, atEvent=event,
                      origin=source[1:], marks=marks, masked=sorted(set(JOINT)-set(marks)))
        for lane in ('before','after'):
            sample = [s for s in view[lane] if s[0] <= t][-1]
            value = sample[1]
            overlay = isinstance(value,str) and value.startswith('@')
            key, n = normalized('Vault',value[1:] if overlay else value)
            name = table[key] if overlay else 'accepted'
            try:
                p = clip(name,key)[n,:,:3,3] @ directions[row].T
            except (KeyError,FileNotFoundError,IndexError):
                missing.append([identity,lane,name,key,n])
                break
            pose_sources[name+'/'+key] = sha256(clip(name,key).tobytes()).hexdigest()
            errors = {}
            weights = []
            for joint, mark in marks.items():
                delta = (p[JOINT[joint]]-mark['screen'])*(100/H)
                errors[joint] = delta.tolist()
                weights.append(mark['weight'])
            ds = np.sum(np.square(list(errors.values())),axis=1)
            rms = float(np.sqrt(np.average(ds,weights=weights)))
            result[lane] = dict(pose=value, start=sample[0], track=name+'/'+key, key=n,
                                residualsHeightPct=errors, rmsHeightPct=rms,
                                rawAlphaIoU=iou(expected,mask(image(sample[2]))))
        else:
            all_rows[identity] = result
            for group in (kind,kind+'/'+label,kind+'/'+label+'/'+d,kind+'/all/'+d):
                groups[group].append(result)
    if not all_rows:
        raise ValueError('No matched observations')
    return dict(actor='Vault', heightMetres=H, slope=22.5, directions=HEADINGS,
                inference='Row headings, source exposure timing and fixed cell registration. '
                          'Time is first event if aligned, otherwise centre of inferred exposure. '
                          'Half weight on uncertain picks. Mask absent or ambiguous points. '
                          'Raw IoU contains baked source shadows and weapons, scene effects excluded. '
                          'Do not certify a matched silhouette from this stress test.',
                book=sha256(book.read_bytes()).hexdigest(), tracks=pose_sources,
                stats={k:summarize(v) for k,v in sorted(groups.items())},
                missing=missing, cases=list(all_rows.values()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('comparison','accepted','table','marks','extra','output'):
        parser.add_argument(arg,type=Path)
    args = parser.parse_args()
    report = evaluate(args)
    for name, stats in report['stats'].items():
        if name.count('/') > 1:
            continue
        print(name,stats['cells'],stats['visible'],*[
            round(stats[l]['rmsHeightPct'][k],3) for l in ('before','after') for k in ('p50','p95')])
    args.output.write_text(json.dumps(report,separators=(',',':'))+'\n')
    if report['missing']:
        raise SystemExit(f'Check {len(report["missing"])} missing observations')
