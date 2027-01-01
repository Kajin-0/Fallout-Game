"""Export aggregate tables. Do not distribute scan.json, dossiers, coordinates or projects."""
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
from statistics import median
import sys


def load(p):
    return json.loads(p.read_bytes())


def write(out, name, data):
    data = list(data)
    with (out / (name + '.csv')).open('w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(data[0]))
        w.writeheader()
        w.writerows(data)


def pick(d, columns):
    return {k: d[k] for k in columns.split()}


def summarize(lib, edge, out):
    scan = load(lib / 'scan.json')
    doc = load(lib / 'manifest.json')
    write(out, 'architecture', scan['levels'])
    write(out, 'courses', (
        dict(**pick(d, 'ref width height area walls doors props separating gap pitch wall conflict'),
             plan=d['geometry'], roofShape=d['shape'], adjacentZones=len(d['partitions']))
        for d in scan['list']))
    write(out, 'screening', (dict(stage=k[0], reason=k[1], attempts=v)
                             for k, v in Counter((d['stage'], d['reason'])
                                                 for d in doc['rejections']).items()))
    write(out, 'library', (
        dict(**pick(d, 'key ref role accepted review tier width height area plan shape walls wall pitch doors'),
             rooms=d['proof']['rooms'], entrances=sum(bool(l['exterior']) for l in d['proof']['links']),
             eaveWarnings=sum(bool(l.get('overhead')) for l in d['proof']['links']),
             pins=d['proof']['pins'], fittings=len(d['proof']['faces']),
             sharedStops=len(d['proof']['shared']), walkIn=len(d['proof']['into']) - 1)
        for d in doc['manifest']))
    probes = load(edge / 'edges.json')
    write(out, 'edges', (dict(site=k, **v['summary']) for k, v in probes.items()))
    write(out, 'views', (dict(site=k, **pick(r, 'name w h z blank offset visible'))
                         for k, v in probes.items() for r in v['rows']))
    with (out / 'geography.csv').open() as f:
        census = list(csv.DictReader(f))
    # One vote per family. Use the median of non-empty members in native units.
    by_family = defaultdict(list)
    for r in census:
        if int(r['core']):
            by_family[r['family']].append(r)
    rows = []
    for family, items in by_family.items():
        fields = ['reachable', 'core', 'roadWalk', 'largestField', 'open3', 'largestClearing']
        rows.append(dict(family=family, strata='/'.join(sorted({r['env'] for r in items})),
                         split=items[0]['split'], n=len(items),
                         **{k: median(int(r[k]) for r in items) for k in fields},
                         openFraction=median(int(r['open3'])/int(r['reachable']) for r in items)))
    write(out, 'independent', rows)


if __name__ == '__main__':
    summarize(*map(Path, sys.argv[1:]))
