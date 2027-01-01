"""Offline VF04 hand layer. All points and bend parameters come from the private bake."""
import numpy as np

from vault_female import STANDARD, decode, require



# Sheet block order. The rifle's Raise precedes Unequip. Hammer has no live slot.
_EQUIPMENT = {
    'knife': (24, 'Idle Walk Equip Unequip Dodge Thrust Slash Throw'),
    'stick': (32, 'Idle Walk Equip Unequip Dodge Thrust Slash'),
    'spear': (46, 'Idle Walk Equip Unequip Dodge Thrust Swing Throw'),
    'pistol': (54, 'Idle Walk Equip Unequip Dodge Raise Lower Single'),
    'smg10': (62, 'Idle Walk Equip Unequip Dodge Raise Lower Single Burst'),
    'huntingRifle': (71, 'Idle Walk Equip Raise Unequip Dodge Lower Single Burst'),
    'heavy': (80, 'Idle Walk Equip Unequip Dodge Raise Lower Single Burst Flame'),
    'minigun': (90, 'Idle Walk Equip Unequip Dodge Raise Lower Burst'),
    'rocketLauncher': (98, 'Idle Walk Equip Unequip Dodge Raise Lower Launch'),
}
SLOTS = {f'{family}/{action}': start + index
         for family, (start, actions) in _EQUIPMENT.items()
         for index, action in enumerate(actions.split())}
SLOTS['free/Punch'] = 8


def verify_catalog(original, installed):
    """Check the full registration change. Include keys with no independent art."""
    require(original.keys() == installed.keys() and SLOTS.keys() <= installed.keys(),
            'Changed inventory')
    changed = {'src', 'size', 'frames', 'sha256'}
    for key, old in original.items():
        new = installed[key]
        if key not in SLOTS:
            require(new == old, 'Unrelated change')
            continue
        require(new['source'] == [133, SLOTS[key]] and not new.get('unfinished'),
                'Wrong original')
        require({k: v for k, v in new.items() if k not in changed} ==
                {k: v for k, v in old.items() if k not in changed}, 'Changed selector')
        require(len(new['frames']) == len(old['frames']) > 0
                and all(len(row) == 6 for row in new['frames']), 'Exposure count')
    require(len(installed['free/Punch']['frames']) == 9
            and sum(len(installed[key]['frames']) for key in SLOTS) == 626,
            'Incomplete motion bank')


def articulate(surface, ids, local, gain, palm):
    """Transport hand targets in the posed palm frame with a fixed wrist boundary."""
    require(ids.ndim == 1 and ids.dtype.kind in 'iu' and len(ids)
            and ids.min() >= 0 and ids.max() < len(surface)
            and np.all(ids[1:] > ids[:-1]), 'Invalid hand mask')
    require(gain.shape == ids.shape and local.shape == (len(ids), 3)
            and np.isfinite(local).all() and np.all((0 <= gain) & (gain <= 1)),
            'Invalid contact targets')
    require(palm.shape == (4, 4) and np.isfinite(palm).all(), 'Invalid palm')
    axes = palm[:3, :3]
    require(np.allclose(axes.T @ axes, np.eye(3), atol=1e-6)
            and np.linalg.det(axes) > 0, 'Non-rigid palm')
    target = local @ axes.T + palm[:3, 3]
    surface[ids] += gain[:, None] * (target - surface[ids])


def register(previous, original, record, pages, replay, delta):
    """Only replace plate coordinates and identity. Keep the engine clocks and routes."""
    key = record['key']
    require(key in SLOTS and previous['source'] == [133, SLOTS[key]], 'Wrong slot')
    require(previous['standard'] == STANDARD and previous['weightRevision'] == 'vf03-r02'
            and previous['weightDigest'] == delta and not previous.get('unfinished')
            and previous['source'][0] == 133 and original['key'] == key
            and previous['frames'] == original['frames']
            and previous['sha256'] == original['atlas']['sha256'], 'Wrong baseline')
    count = len(previous['frames'])
    require(count > 0 and count == len(record['frames']) == len(replay)
            and count == len(original['proof']) == len(record['proof']), 'Wrong clock')
    for old, row, check in zip(original['proof'], record['proof'], replay, strict=True):
        require(old['delta'] == row['delta'] == delta == check['delta'], 'Weights')
        for field in ('pose', 'surface', 'body', 'hair', 'hands'):
            require(len(row[field]) == 64 and row[field] == check[field], 'Failed replay')
        require(old['hair'] == row['hair'] and len({row['body'], row['hair'],
                                                   row['surface']}) == 3, 'Hair')
        for field in ('prop', 'muzzle', 'axis', 'flash', 'free_prop'):
            require(old.get(field) == row.get(field) == check.get(field), 'Prop or effect')
    page = decode(pages, record)
    atlas = record['atlas']
    path = 'art/takes/VaultFemale/issue-vf04-' + key.replace('/', '-') + '-'
    return dict(previous, frames=record['frames'], sha256=atlas['sha256'],
                size=atlas['size'], src=path+atlas['sha256'][:16]+'.webp'), page
