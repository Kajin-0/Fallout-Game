"""Summarize a surface intervention with identical skeletal inputs."""

import numpy as np


def intervention(first, second, material, fixed, *, threshold=0.0):
    """Measure matched point movement in input units with an exact control check.

    Each evaluation provides (vertices, joint centres, joint axes). Compare only
    like-for-like material samples. The protected set is verified independently
    of the selected measurement set. Tiny motion can be counted separately with
    a threshold, which never relaxes the fixed-region check.
    """
    a, b = [np.asarray(e[0], float) for e in (first, second)]
    if a.shape != b.shape or a.ndim != 2 or a.shape[1] != 3 or not np.isfinite([a, b]).all():
        raise ValueError("expected corresponding finite xyz arrays")
    if not np.isfinite(threshold) or threshold < 0:
        raise ValueError("invalid reporting threshold")
    for index, shape in [(1, (3,)), (2, (3, 3))]:
        x, y = np.asarray(first[index]), np.asarray(second[index])
        if (x.shape[1:] != shape or not x.size or not np.isfinite(x).all()
                or not np.array_equal(x, y)):
            raise ValueError("different or invalid control inputs")
    if len(first[1]) != len(first[2]):
        raise ValueError("centre and axis counts differ")
    for mask in (material, fixed):
        if np.shape(mask) != (len(a),) or np.asarray(mask).dtype != bool or not np.any(mask):
            raise ValueError("expected nonempty masks on this surface")
    if not np.array_equal(a[fixed], b[fixed]):
        raise ValueError("protected point changed")
    d = np.linalg.norm(b[material] - a[material], axis=1)
    return dict(count=d.size, moved=int(np.sum(d > threshold)),
                rms=float(np.sqrt(np.mean(d*d))), peak=float(d.max()))


def component(vector, direction):
    """Project a vector field onto a common reference direction."""
    v, axis = np.asarray(vector, float), np.asarray(direction, float)
    if (v.shape[-1:] != (3,) or not np.isfinite(v).all()
            or axis.shape != (3,) or not np.isfinite(axis).all() or not np.linalg.norm(axis)):
        raise ValueError("expected finite xyz and a nonzero direction")
    return v @ (axis / np.linalg.norm(axis))
