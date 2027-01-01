"""Offline VF04 hand layer. All points and bend parameters come from the private bake."""
import numpy as np

from vault_female import STANDARD, decode, require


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
    family, action = key.split('/')
    groups = ('stick', 'knife', 'spear', 'pistol', 'smg10', 'huntingRifle',
              'heavy', 'minigun', 'rocketLauncher')
    require((family in groups and action.isalnum()) or key == 'free/Punch', 'Wrong slot')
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
