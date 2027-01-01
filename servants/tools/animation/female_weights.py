"""Sparse, reversible VaultFemale skin derivatives. No calibration or assets."""
from copy import copy
from hashlib import sha256

import numpy as np
from scipy.sparse import csr_matrix


def fingerprint(a):
    return sha256(np.ascontiguousarray(a).tobytes()).hexdigest()


def patch(weights, indices, before, after, *, allowed, columns, source, reverse=False):
    """Validate both ends of the edit and return an independent weight buffer."""
    if weights.ndim != 2 or weights.dtype != np.float32:
        raise ValueError('Expected native float32 weights')
    n, m = weights.shape
    ids = np.asarray(indices)
    if (ids.ndim != 1 or ids.dtype.kind not in 'iu' or not len(ids)
            or ids.min() < 0 or ids.max() >= n or np.any(ids[1:] <= ids[:-1])):
        raise ValueError('Invalid vertex set')
    if allowed.shape != (n,) or allowed.dtype != bool or not allowed[ids].all():
        raise ValueError('Outside the allowed surface')
    if len(set(columns)) != 3 or min(columns) < 0 or max(columns) >= m:
        raise ValueError('Expected three distinct joint channels')
    for rows in before, after:
        if (rows.shape != (len(ids), m) or rows.dtype != weights.dtype
                or not np.isfinite(rows).all() or rows.min() < 0 or rows.max() > 1):
            raise ValueError('Invalid weight rows')
    if not np.allclose(after.sum(1, dtype=np.float64), 1, atol=1e-7, rtol=0):
        raise ValueError('Unnormalized derivative')
    if (np.any(np.delete(before, columns, axis=1) != np.delete(after, columns, axis=1))
            or np.any(np.all(before == after, axis=1))):
        raise ValueError('Unexpected channels or empty edit')
    expected, target = (after, before) if reverse else (before, after)
    if not np.array_equal(weights[ids], expected):
        raise ValueError('Stale vertex rows')
    out = weights.copy()
    out[ids] = target
    if fingerprint(out if reverse else weights) != source:
        raise ValueError('Source mismatch')
    out.flags.writeable = False
    return out


def skin_copy(native, derivative):
    """Use an independent DQ skin buffer. Keep the accepted bind and rigid guard intact."""
    native.assert_intact()
    if (native.name != 'VaultFemale' or derivative.shape != native.weights.shape
            or derivative.dtype != native.weights.dtype or derivative.flags.writeable
            or not np.array_equal(derivative[native.keep], native.weights[native.keep])):
        raise ValueError('Wrong actor, buffer or protected region')
    clone = copy(native)
    clone.w = csr_matrix(derivative[native.body])
    clone.total = np.ravel(clone.w.sum(axis=1)).astype('d')
    return clone


def register(previous, original, record, pages, replay, delta):
    """Replace an existing modeled take after independent two-surface replay."""
    from vault_female import STANDARD, decode, require

    key = record['key']
    require(previous['standard'] == STANDARD and not previous.get('unfinished')
            and previous['source'][0] == 133 and original['key'] == key
            and key != 'free/Idle' and previous['frames'] == original['frames']
            and previous['sha256'] == original['atlas']['sha256'], 'Wrong source')
    count = len(previous['frames'])
    require(count > 0 and count == len(record['frames']) == len(replay)
            and count == len(original['proof']) == len(record['proof']), 'Wrong clock')
    require(len(delta) == 64 and all(c in '0123456789abcdef' for c in delta), 'Weight ledger')
    for old, row, check in zip(original['proof'], record['proof'], replay, strict=True):
        require(row['delta'] == delta == check['delta'], 'Wrong derivative')
        for field in ('pose', 'surface', 'body', 'hair'):
            require(len(row[field]) == 64 and row[field] == check[field], 'Failed replay')
        require(len({row['body'],row['hair'],row['surface']}) == 3, 'Separate surfaces')
        require(old.get('prop') == row.get('prop') == check.get('prop'), 'Moved prop')
        if key != 'free/Throw':
            require(old['pose'] == row['pose'] and old['hair'] == row['hair'], 'Changed motion')
    if key == 'free/Survey':
        require(record['frames'][0] == record['frames'][-1] and previous['ms'] == [115]*18,
                'Rest and gesture')
    page = decode(pages, record)
    atlas = record['atlas']
    path = 'art/takes/VaultFemale/issue-vf03-r02-' + key.replace('/', '-') + '-'
    take = dict(previous, frames=record['frames'], sha256=atlas['sha256'],
                size=atlas['size'], src=path+atlas['sha256'][:16]+'.webp',
                weightRevision='vf03-r02', weightDigest=delta)
    return take, page
