"""Use the merged R19 frame rectangles as lower bounds throughout the bake."""
import json
import os
import subprocess
import sys
import time
import banks
import room


def load_parent():
    banks.src = subprocess.check_output(
        ['git', 'show', os.environ['PIN']+':servants/engine/frames.js'], text=True)
    banks.human, banks.runsets, banks.layers = map(
        banks.load, ('humanFrames', 'runCells', 'humanLayers'))
    assert banks.files == banks.load('humanSheets')
    assert banks.roads == banks.load('runSheets')


def bake(name):
    banks.Plates = room.Padded
    banks.start = time.time()
    banks.configure(name)
    for bank in [*banks.weapons, 'body', *['run-'+k for k in banks.carries], 'layers']:
        banks.one(bank)
    room.update()


def project(name):
    import rebase
    import registry
    original = registry.frames

    def parent(actor):
        for key, m, meta, ppm, rows in original(actor):
            if not key.isdigit():
                motion, frame = key.split(':')
                if motion.endswith('/Run'):
                    cells = banks.runsets[actor][motion.split('/')[0]][int(frame)]
                    paths = banks.roads
                else:
                    cells = banks.human[actor][motion][int(frame)]
                    paths = banks.files
                before = [[paths[r[0]][4:], *r[1:7]] for r in cells]
                for a, b in zip(rows, before):
                    assert a[0] == b[0] and a[1]+a[5] == b[1]+b[5] and a[2]+a[6] == b[2]+b[6]
                rows = before
            yield key, m, meta, ppm, rows

    registry.frames = parent
    rebase.engine.frames = rebase.frames
    if name == 'lower':
        rebase.lower()
    else:
        rebase.engine.read_index = lambda _: rebase.compare(name)
        rebase.engine.build(name)


if __name__ == '__main__':
    load_parent()
    actor = sys.argv[1]
    if actor != 'lower':
        bake(actor)
    project(actor)
