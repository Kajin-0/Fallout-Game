"""Transfer the approved unarmed engagement to the four registered suits.

The common armature permits transporting the original joint basis and
retaining each target's own rest offsets. No extra keys, blending or
heading changes. The receiving suit keeps its own skin and rigid head.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import numpy as np

from body_motion import PARENTS
from gestures import collect
from tracks import LockedRig, encode, load_takes, revision, write_takes

# Label, source strip, approved clock length.
MOVES = {'Punch': (8, 10), 'Kick': (9, 16), 'Dodge': (5, 8),
         'Hit1': (6, 6), 'Hit2': (7, 6)}
SUITS = ('Combat', 'Metal', 'Leather', 'Jacket')


def transfer(rig, rest, src):
    """Account for the small rest-axis differences of the original exports."""
    if (list(rig.names) != rest['names'] or rest['parents'] != PARENTS or
            not np.array_equal(rig.neutral, rest['bind'])):
        raise ValueError('Expected a compatible registered male armature')
    zero = np.asarray(rest['pose'])
    if np.max(abs(zero - rig.zero)) > 2.e-6:
        raise ValueError('Unrecognized joint axes')
    if np.array_equal(zero, rig.zero):
        return src.copy()
    # Preserve the same world rotation relative to each joint's zero space.
    out = rig.zero.copy()
    delta = src[:, :3, :3] @ np.linalg.inv(zero[:, :3, :3])
    out[:, :3, :3] = delta @ rig.zero[:, :3, :3]
    out[0, :3, 3] += src[0, :3, 3] - zero[0, :3, 3]
    for j in range(1, len(out)):
        p = PARENTS[j]
        out[j, :3, 3] = out[p, :3, 3] + delta[p] @ (rig.home[j] - rig.home[p])
    return out


def engage(q, rest, parent, own, key, overrides):
    name = key.split('/')[1]
    if len(parent) != MOVES[name][1]:
        raise ValueError('Unexpected number of keys')
    soles = [q.w[:, i:i+2].sum(1) > .65 for i in (14, 18)]
    rows, checks = [], []
    for index, (pose, info) in enumerate(parent):
        if info.get('prop') is not None:
            raise ValueError('Expected an empty hand')
        row = deepcopy(info)
        if index == len(parent)-1:
            # Return to this outfit's accepted neutral controller.
            matrix = own.pose[0].copy()
            row = deepcopy(own.meta[0])
        else:
            matrix = transfer(q, rest, pose)
        # Only an approved arm-chain adjustment is accepted here.
        for side, degrees in overrides.get(str(index), {}).items():
            from rig import rot
            j = {'right': 5, 'left': 9}[side]
            group = slice(j, j+3)
            pivot = matrix[j, :3, 3].copy()
            swing = rot(*degrees)
            matrix[group, :3, 3] = (matrix[group, :3, 3] - pivot) @ swing.T + pivot
            matrix[group, :3, :3] = swing @ matrix[group, :3, :3]
        q.restore(key, index, matrix, row)
        body = q.skin()
        low = [float(body[mask, 2].min()) for mask in soles]
        floor = min(low)
        if not np.isfinite(floor) or abs(floor) > .16:
            raise ValueError((q.name, key, index, low))
        # The ground lies under the lower boot. This is part of the pose,
        # never a change to the projection or an alignment to the sprite.
        matrix[:, 2, 3] -= floor
        q.restore(key, index, matrix, row)
        row.update(points={k: v.tolist() for k, v in q.landmarks().items()})
        checks.append(dict(z=-floor, soles=[v - floor for v in low]))
        rows.append((matrix, row))
    return collect(rows, 'Approved Vault unarmed performance / ' + q.name), checks


def make(root, target, actor, names, changes):
    original = root/'collection-5'
    vault = original/'Vault'
    rest = json.loads((vault/'rest.json').read_bytes())
    accepted = json.loads((vault/'manifest.json').read_bytes())['entries']
    sheet = load_takes(vault)
    local = load_takes(original/actor)
    q = LockedRig(root, actor)
    bank, index = {}, {}
    for name in names:
        key = 'free/' + name
        parent = sheet[key]
        if revision(parent) != accepted[key]['revision']:
            raise ValueError('Unregistered donor')
        settings = changes.get(actor, {}).get(key, {})
        take, checks = engage(q, rest, parent, local['free/Idle'], key, settings)
        clock = deepcopy(accepted[key]['clock'])
        # #8 and #9 include an extra return exposure in the supplied sheet.
        # The game ends on its own neutral hold and retains the approved
        # ten or sixteen slots, including the original impact window.
        clock.update(original=[142, MOVES[name][0]], reference_ms=None)
        if name == 'Kick':
            clock['events'] = {'6': 'contact window'}
        bank[key] = take
        index[key] = dict(mode='registered empty hand', revision=revision(take),
                          source=revision(parent), rest=revision(local['free/Idle']),
                          controls=settings, clock=clock, ground=checks)
    folder = target/actor
    if folder.exists():
        raise FileExistsError(folder)
    write_takes(folder, bank)
    (folder/'manifest.json').write_text(encode(dict(actor=actor, entries=index))+'\n')
    print(actor, ', '.join(bank), sum(map(len, bank.values())), 'poses', flush=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('masters', type=Path)
    p.add_argument('target', type=Path)
    p.add_argument('actor', choices=SUITS)
    p.add_argument('moves', nargs='+', choices=MOVES)
    p.add_argument('--overrides', type=Path)
    opts = p.parse_args()
    make(opts.masters, opts.target, opts.actor, opts.moves,
         json.loads(opts.overrides.read_bytes()) if opts.overrides else {})
