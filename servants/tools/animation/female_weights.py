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
