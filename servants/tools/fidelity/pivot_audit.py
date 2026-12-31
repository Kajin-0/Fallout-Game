"""Compare posed child origins with parent-local reference pivots."""
import numpy as np


def local_pivots(matrices, parents):
    """Use the inverse linear block so even rounded source bases round trip."""
    x = np.asarray(matrices, dtype=float)
    p = np.asarray(parents)
    if p.ndim != 1 or not p.size or p.dtype.kind not in 'iu':
        raise ValueError('Expected ordered parent indices')
    if p[0] != -1 or np.any((p[1:] < 0) | (p[1:] >= np.arange(1, p.size))):
        raise ValueError('Expected a single root and parent-first order')
    if x.shape[-3:] != (p.size, 4, 4) or not np.isfinite(x).all():
        raise ValueError('Invalid matrix data')
    bases = np.take(x, p[1:], axis=-3)
    offsets = x[..., 1:, :3, 3] - bases[..., :3, 3]
    return np.linalg.solve(bases[..., :3, :3], offsets[..., None])[..., 0]


def pivot_errors(reference, poses, parents):
    """Return pivot displacement and signed length changes, in input units."""
    rest = local_pivots(reference, parents)
    test = local_pivots(poses, parents)
    length = np.linalg.norm
    return length(test - rest, axis=-1), length(test, axis=-1) - length(rest, axis=-1)
