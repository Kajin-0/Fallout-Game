"""Derive cast support displacements in metres from each native bake."""
import json
import statistics
from wardrobe import records, view


def contacts(bake, run):
    count = 20 if run else 8  # Exclude the four branch/gather keys.
    frames = bake['samples'][:count]
    if len(frames) != count:
        raise ValueError('Unexpected support sequence')
    # Heel-strike to release. Keep flight free of a support constraint.
    spans = [(8, 13, 'L'), (18, 23, 'R')] if run else [(3, 5, 'R'), (7, 9, 'L')]
    if not run and bake['key'] == 'free/Walk':
        spans = [(2, 5, 'R'), (6, 9, 'L')]
    steps = []
    for first, last, side in spans:
        marks = [frames[i % count]['feet']['boot.' + side]['sole'] for i in range(first, last+1)]
        steps.extend(a[1]-b[1] for a, b in zip(marks, marks[1:]))
    pitch = statistics.median(steps)
    if not .09 < pitch < .27 or min(steps) < .08:
        raise ValueError('Inspect contact registration ' + bake['key'])
    rows = [None] * count
    for first, last, side in spans:
        for i in range(first, last+1):
            sample = frames[i % count]
            sole = sample['feet']['boot.' + side]['sole']
            rows[i % count] = [i - (first+last)/2, view(sole, sample['elevation'])]
    return [round(pitch, 6), rows]


def table(here, prior):
    out = {}
    for key, path in records(here, prior, 'VaultFemale').items():
        if key.endswith(('/Walk', '/Run')) and key.split('/')[0] not in ('hammer', 'stick'):
            out[key] = contacts(json.loads(path.read_bytes()), key.endswith('/Run'))
    return json.dumps(out, separators=(',', ':')).encode()
