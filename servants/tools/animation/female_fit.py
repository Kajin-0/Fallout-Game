"""Offline registration for one articulated performance against multiple views."""
import numpy as np


def triangulate(cameras, observations, confidence, prior, ridge, scale, iterations=4):
    """Robust signed least squares. Zero confidence excludes an occluded view."""
    p = np.asarray(cameras, dtype=float)
    q = np.asarray(observations, dtype=float)
    w = np.asarray(confidence, dtype=float)
    x0 = np.asarray(prior, dtype=float)
    if (p.shape != (len(q), 2, 3) or q.shape != (len(q), 2) or
            w.shape != (len(q),) or x0.shape != (3,) or
            not all(np.isfinite(t).all() for t in (p, q, w, x0)) or
            np.any(w < 0) or ridge <= 0 or scale <= 0 or iterations < 1):
        raise ValueError('Invalid observations')
    x = x0
    for _ in range(iterations):
        err = p @ x - q
        gain = w / np.sqrt(1 + np.sum(err * err, axis=1) / scale**2)
        a = (p * gain[:, None, None]).reshape(-1, 3).T
        x = np.linalg.solve(a @ p.reshape(-1, 3) + ridge * np.eye(3),
                            a @ q.ravel() + ridge * x0)
    return x


def rigid_jacobian(v):
    """Derivative of world offsets under an incremental rotation vector."""
    v = np.asarray(v, dtype=float)
    x, y, z = np.moveaxis(v, -1, 0)
    zero = np.zeros_like(x)
    return np.stack((zero, z, -y, -z, zero, x, y, -x, zero),
                    axis=-1).reshape(v.shape + (3,))


def step(jacobian, residual, sigma, limit):
    """Solve one damped step with bounded influence per signed residual."""
    if not (sigma > 0 and limit > 0 and np.isfinite(residual).all()
            and np.isfinite(jacobian).all()):
        raise ValueError('Invalid fit')
    w = 1 / np.sqrt(1 + np.square(residual / limit))
    a = jacobian.T * w
    return np.linalg.solve(a @ jacobian + sigma * np.eye(a.shape[0]), -a @ residual)


def verify_armed(before, after, changed):
    """Reject a stale armed page or any change to the frozen free actions."""
    from female_hands import SLOTS, verify_catalog
    from vault_female import require

    verify_catalog(before, after)
    actual = {key for key in before if before[key] != after[key]}
    require(actual == set(changed) and actual <= SLOTS.keys() - {'free/Punch'},
            'Wrong adoption set')
    for key in actual:
        require(after[key]['sha256'] != before[key]['sha256'], 'Stale page')


def register(previous, original, record, pages, replay, delta):
    """A rigid prop may move. Its class, visibility, shot and release must agree."""
    from female_hands import SLOTS
    from vault_female import STANDARD, decode, require

    key = record['key']
    require(key in SLOTS and key != 'free/Punch' and key == original['key']
            and previous['source'] == [133, SLOTS[key]]
            and previous['standard'] == STANDARD and not previous.get('unfinished')
            and previous['weightRevision'] == 'vf03-r02'
            and previous['weightDigest'] == delta
            and previous['frames'] == original['frames']
            and previous['sha256'] == original['atlas']['sha256'], 'Incorrect control')
    n = len(previous['frames'])
    require(n > 0 and n == len(record['frames']) == len(original['proof'])
            == len(record['proof']) == len(replay), 'Wrong duration')
    for old, row, test in zip(original['proof'], record['proof'], replay):
        require(old['delta'] == row['delta'] == delta == test['delta'], 'Wrong skin')
        require(len({row['surface'], row['body'], row['hair']}) == 3, 'Separated hair')
        for field in ('body', 'hair', 'surface', 'pose', 'hands'):
            require(len(row[field]) == 64 and row[field] == test[field], 'Unverified bake')
        require(bool(row.get('prop')) == bool(old.get('prop')), 'Prop exposure')
        for field in ('free_prop', 'flash'):
            require(old.get(field) == row.get(field) == test.get(field), 'Event timing')
        for field in ('prop', 'axis', 'basis', 'muzzle', 'socket'):
            require(test.get(field) == row.get(field), 'Weapon transform')
        if row.get('prop'):
            axes = np.array(row['basis'])
            require(axes.shape == (3, 3) and np.allclose(axes.T @ axes, np.eye(3), atol=1e-6)
                    and np.linalg.det(axes) > 0 and np.allclose(axes[:, 1], row['axis'])
                    and np.isfinite([row['socket'], row['muzzle']]).all(), 'Rigid mount')
    path = decode(pages, record)
    atlas = record['atlas']
    filename = 'art/takes/VaultFemale/issue-vf04-r01-' + key.replace('/', '-')
    return dict(previous, src=filename+'-'+atlas['sha256'][:16]+'.webp',
                frames=record['frames'], sha256=atlas['sha256'], size=atlas['size']), path
