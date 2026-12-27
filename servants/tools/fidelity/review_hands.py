"""Append the real unarmed duel comparisons to a verified offline book.

Only the directions listed by the duel trace were tested in that particular
encounter. Show the other registered perspectives with the same observed
sample times and label them as alternate views.
"""
import argparse
import json
import os
from pathlib import Path

from review_bank import Book, Installed, Source, tidy, HEADINGS

LABELS = {
    'Punch': (8, 'Punch', 'Use the empty first hand on an adjacent target.'),
    'Kick': (9, 'Kick', 'Use the empty second hand on an adjacent target.'),
    'Hit1': (6, 'Hit from front', 'End turn empty-handed facing an attacker.'),
    'Hit2': (7, 'Hit from rear', 'End turn empty-handed facing away from an attacker.'),
    'Dodge': (5, 'Dodge', 'End turn empty-handed. The nearby attack misses.')
}


def guide(move, source, start, mark, end):
    """Inferred exposures in source order, aligning the visible contact."""
    block = LABELS[move][0]
    n = source.count(block)
    hit = {'Punch': 3, 'Kick': 6}.get(move)
    for i in range(n):
        if hit is None:
            at = start + (end-start)*i/n
        elif i < hit:
            at = start + (mark-start)*i/hit
        else:
            at = mark + (end-mark)*(i-hit)/(n-hit)
        yield tidy(at), block, i


def read(file):
    raw = file.read_text()
    if not raw.startswith('window.reviewBook='):
        raise ValueError('Unrecognized book')
    return json.loads(raw.split('=', 1)[1].strip().removesuffix(';'))


def extend(source, control, candidate, trace, old, output):
    book = read(old/'Book.js')
    if output.exists() or book['direction'] != HEADINGS:
        raise ValueError('Supply the verified input and a new output folder')
    evidence = json.loads(trace.read_bytes())
    if not evidence.get('passed'):
        raise ValueError('Duel evidence not approved')
    sets = {}
    for before, after in zip(evidence['before'], evidence['after'], strict=True):
        for field in ('actor', 'move', 'd', 'hz', 'route', 'ticks', 'hit', 'cues', 'end', 'origin'):
            if before[field] != after[field]:
                raise ValueError('Changed duel state or clock')
        if after['keys'] == before['keys']:
            continue
        sets.setdefault((after['actor'], after['move']), {})[after['d']] = before, after
    if len(sets) != 14:
        raise ValueError('Expected fourteen changed attacks and reactions')
    cache = Book(output)
    offset = len(book['regions'])
    source = Source(source)
    base, live = Installed(control, False), Installed(candidate, True)

    def add(cell):
        return None if not cell else cache.add(cell) + offset

    for (skin, move), pairs in sets.items():
        block, label, hint = LABELS[move]
        code = 'unarmed-' + move.lower()
        entry = book['actions'].setdefault(code, dict(
            item='Empty hand', action=label, details=hint, blocks=[block],
            source=source.title(block), views={}))
        if skin in entry['views']:
            raise ValueError('Duplicate comparison')
        views = entry['views'][skin] = []
        for d in range(6):
            sample = d if d in pairs else min(pairs)
            x, y = pairs[sample]
            hold = y['route'][2]*1000
            contact = y['contact'][1]*1000
            first = next(t*1000 for name, _, t, _ in y['keys']
                         if str(name).startswith('@free/'+move+':'))
            marks = [[tidy(contact), 'Miss' if move == 'Dodge' else 'Contact']]
            end = min(hold, first + {'Hit1':400, 'Hit2':400, 'Dodge':500}.get(move, hold))
            strip = [[t, b, i, add(source.cell(b, i, d)), add(source.cell(b, i, d, True))]
                     for t, b, i in guide(move, source, first, contact, end)]

            def sequence(game, log):
                frames = []
                for pose, _, t, _ in log['keys']:
                    body, shade = game.region(skin, d, pose)
                    frames.append([tidy(1000*t), pose, add(body), add(shade)])
                return frames

            left, right = sequence(base, x), sequence(live, y)
            views.append(dict(span=tidy(hold), hz=y['hz'], events=marks,
                              source=strip, before=left, after=right,
                              observed=sample, change=True,
                              timing=[r[0] for r in left] != [r[0] for r in right]))

    pages=publish(book, old, output, cache)
    print(len(sets), 'changes', sum(map(len, sets.values())), 'observed directions',
          6*len(sets), 'registered views', pages, 'additional pages')


def publish(book, old, output, cache):
    output.mkdir(parents=True)
    (output/'Plates').mkdir()
    for item in book['images']:
        file = Path(item)
        if file.parent != Path('Plates') or file.suffix != '.webp':
            raise ValueError('Unexpected plate path')
        os.link(old/file, output/file)
    rows = cache.finish()
    for row in rows['regions']:
        row[0] += len(book['images'])
    book['regions'].extend(rows['regions'])
    book['images'].extend(rows['images'])
    content = json.dumps(book, separators=(',', ':'), ensure_ascii=False, allow_nan=False)
    (output/'Book.js').write_text('window.reviewBook='+content+';\n')
    return len(rows['images'])


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    for name in ('source', 'control', 'candidate', 'trace', 'old', 'output'):
        p.add_argument(name, type=Path)
    extend(**vars(p.parse_args()))
