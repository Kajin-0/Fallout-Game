"""Reproduce the ARCH01 masked socket experiment from private LD03 inputs.

Pass the proof directory, installed kit and an empty private output directory.
Write only to the latter. The editor has no dependency on these files.
"""
import csv
import gzip
import hashlib
import itertools
import json
import math
import sys
from collections import Counter, defaultdict, namedtuple
from pathlib import Path

Pin = namedtuple('Pin', 'x y name kind')
AXES = [(126, -32), (84, 64), (-126, 32), (-84, -64)]
STEPS = AXES + [(84, 0), (-84, 0), (42, -32), (-42, 32), (42, 32), (-42, -32)]
TASKS = ('straight', 'corner', 'fence', 'door', 'roof')


def cohort(level):
    site = level[:-1]
    if site.startswith(('kla', 'redd', 'redm', 'redw', 'broken', 'bhrnd')):
        return 'town'
    if site in ('modinn', 'geckjunk', 'denres1', 'sfchina2', 'newrgo', 'vctyvlt'):
        return 'building'
    return 'train'


def role(item):
    if 'door' in item['role'].lower():
        return 'door'
    if item['layer'] == 'walls':
        if any(word in item['role'].lower() for word in ('fence', 'rail')):
            return 'fence'
        return 'wall'


def pins(site, rows, index, frm, kit):
    walls, caps = [], []
    for _, key, x, y, *_ in rows:
        item = index[key]
        kind = role(item)
        if kind:
            walls.append(Pin(x, y, frm.get(key, item['subject'].lower()), kind))
    file = 'survey-' + site[:-1].replace('_', '-') + '.json'
    data = json.loads((kit / 'survey/sites' / file).read_bytes())
    layer = next(m for m in data['maps'] if m['elevation'] == int(site[-1]))
    for item in layer['objects']:
        if item['id'].startswith('cap-'):
            family = index[item['proto']]['subject'][:4].lower()
            caps.append(Pin(item['x'], item['y'], family, 'roof'))
    yield from components(walls, STEPS)
    yield from components(caps, AXES)


def socket(kind, adjacent):
    if kind != 'wall':
        return kind
    directions = {i for i, _ in adjacent if i < 4}
    if len(directions) == 2:
        return 'straight' if directions in ({0, 2}, {1, 3}) else 'corner'
    return 'junction' if len(directions) > 2 else 'end'


def components(entries, steps):
    # Candidate contacts only. A pin can host multiple different parts.
    at = defaultdict(list)
    for node in entries:
        at[node.x, node.y].append(node)
    used = set()
    for first in entries:
        if first in used:
            continue
        queue, motif, observed = [first], set(), []
        used.add(first)
        for node in queue:
            adjacent = []
            for i, (dx, dy) in enumerate(steps):
                for other in at.get((node.x + dx, node.y + dy), ()):
                    if other not in used:
                        queue.append(other)
                        used.add(other)
                    adjacent.append((i, other.name))
            adjacent = tuple(sorted(adjacent))
            for pair in itertools.combinations(adjacent, min(2, len(adjacent))):
                motif.add((node.name, pair))
            observed.append((socket(node.kind, adjacent), node.name, adjacent))
        yield observed, motif


def train(data, out):
    held = [m for site, _, m in data if cohort(site) != 'train']
    inv = defaultdict(set)
    for i, motif in enumerate(held):
        for key in motif:
            inv[key].add(i)

    def overlaps(motif):
        for i in set().union(*(inv[key] for key in motif)):
            other = held[i]
            if .8 * len(motif) <= len(other) <= 1.25 * len(motif):
                if len(motif & other) >= .8 * len(motif | other):
                    return True
        return False

    freq, cond, edges = (defaultdict(Counter) for _ in range(3))
    kept = purged = 0
    patterns = Counter()
    for site, observations, motif in data:
        if cohort(site) != 'train':
            continue
        if overlaps(motif):
            purged += len(observations)
            continue
        kept += len(observations)
        for task, name, adjacent in observations:
            freq[task][name] += 1
            for i, neighbor in adjacent:
                cond[task, i, neighbor][name] += 1
                edges[name, i, neighbor][site] += 1
            if len(adjacent) >= 2:
                patterns[task, name, adjacent] += 1
    print('groups, purged pins, kept pins, edges, repeated patterns',
          len(data), purged, kept, len(edges), sum(v >= 2 for v in patterns.values()))
    with gzip.open(out / 'observations.json.gz', 'xt') as f:
        json.dump([[a, STEPS[i], b, sum(s.values()), len({k[:-1] for k in s}), s]
                   for (a, i, b), s in edges.items()], f)
    return freq, cond


def test(data, freq, cond):
    metrics = defaultdict(Counter)
    for site, observations, _ in data:
        if cohort(site) == 'train':
            continue
        for task, hidden, adjacent in observations:
            if task not in TASKS:
                continue
            # No map name, centre identity or absolute position in the vote.
            support = Counter()
            for i, neighbor in adjacent:
                c = cond.get((task, i, neighbor))
                if c:
                    for key, count in c.items():
                        support[key] += math.log1p(count) * count / sum(c.values())
            top = [key for key, _ in support.most_common(3)]
            m = metrics[cohort(site) + ' ' + task]
            m['n'] += 1
            m['absent'] += hidden not in freq[task]
            m['baseline'] += freq[task].most_common(1)[0][0] == hidden
            m['abstain'] += not top
            m['top1'] += bool(top and top[0] == hidden)
            m['top3'] += hidden in top
    return metrics


def main(proof, kit, out):
    out.mkdir(parents=True, exist_ok=True, mode=0o700)
    rows = json.loads((proof / 'db.json').read_bytes())
    names = ('db.json', 'index.csv', 'framekeys.json', 'rooms.json', 'buildings.json')
    with (out / 'split.json').open('x') as f:
        json.dump(dict(levels={k: cohort(k) for k in sorted(rows)},
                       hashes={n: hashlib.sha256((proof / n).read_bytes()).hexdigest()
                               for n in names}), f)
    with (proof / 'index.csv').open() as f:
        index = {item['id']: item for item in csv.DictReader(f)}
    keys = json.loads((proof / 'framekeys.json').read_bytes())
    frm = {k: Path(path).stem for path, items in keys.items() for k in items}
    data = [(s, obs, motif) for s in sorted(rows)
            for obs, motif in pins(s, rows[s], index, frm, kit)]
    metrics = test(data, *train(data, out))
    (out / 'results.json').write_text(json.dumps(metrics, indent=2))


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))
