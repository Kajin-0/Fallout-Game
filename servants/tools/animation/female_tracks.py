"""Offline common-clock measurements for directional animation tracks."""
import numpy as np


def links(confidence, loop=False):
    """Yield directed pairs and support common to both observations."""
    w = np.asarray(confidence, dtype=float)
    if (w.ndim < 1 or not len(w) or not np.isfinite(w).all()
            or np.any(w < 0) or np.any(w > 1)):
        raise ValueError('Invalid observation support')
    for i in range(len(w) - 1 + int(loop and len(w) > 1)):
        j = (i + 1) % len(w)
        yield i, j, np.minimum(w[i], w[j])


def direction(u, v, floor):
    """Signed turn in degrees. Leave stationary or shortened cues undefined."""
    u, v = np.asarray(u, float), np.asarray(v, float)
    if (u.shape != v.shape or u.shape[-1:] != (2,) or not floor > 0
            or not np.isfinite(u).all() or not np.isfinite(v).all()):
        raise ValueError('Invalid motion vectors')
    use = np.minimum(np.linalg.norm(u, axis=-1), np.linalg.norm(v, axis=-1)) >= floor
    return np.where(use, np.degrees(np.arctan2(
        u[..., 0]*v[..., 1] - u[..., 1]*v[..., 0], (u*v).sum(-1))), np.nan)


def motion(reference, output, support, floor, loop=False):
    """Measure the actual displacements. No centering, time shifts or resampling."""
    x, y = np.asarray(reference, float), np.asarray(output, float)
    if x.shape != y.shape or x.shape != np.shape(support) + (2,):
        raise ValueError('Unmatched tracks')
    for i, j, weight in links(support, loop):
        a, b = x[j] - x[i], y[j] - y[i]
        yield i, j, weight, np.linalg.norm(b-a, axis=-1), direction(a, b, floor)


def register(previous, original, record, pages, replay, delta):
    """Reuse surface and event validation and reserve a distinct page namespace."""
    from female_fit import register as validated
    from vault_female import require
    item, path = validated(previous, original, record, pages, replay, delta)
    require(item['sha256'] != previous['sha256'], 'Keep unchanged pages')
    item['src'] = item['src'].replace('/issue-vf04-r01-', '/issue-vf04-r02-')
    require('/issue-vf04-r02-' in item['src'], 'Unexpected page route')
    return item, path


def peak(reference, output, weight, floor):
    """Index the strongest comparable step on each clock, retaining ties.

    Missing observations stay missing at their own key index. A static pose
    cannot supply a time of peak motion.
    """
    ref, test, support = (np.asarray(v, float) for v in (reference, output, weight))
    if (not floor > 0 or not ref.ndim == 1 or ref.shape != test.shape
            or ref.shape != support.shape or np.any(support < 0)
            or not all(np.isfinite(v).all() for v in (ref, test, support))):
        raise ValueError('Invalid phase samples')

    def keys(values):
        keep = support > 0
        maximum = np.max(values[keep], initial=0.)
        if maximum < floor:
            return ()
        return tuple(np.flatnonzero(keep & np.isclose(values, maximum)))

    return keys(ref), keys(test)


def segment(observed, projected, certainty, minimum):
    """Compare shaft direction and independent endpoints on a matched mask."""
    a, b, w = (np.asarray(x, float) for x in (observed, projected, certainty))
    if (a.shape != b.shape or a.shape[-2:] != (2, 2)
            or a.shape[:-1] != w.shape or not np.isfinite(w).all()
            or np.any(w < 0) or np.any(w > 1)):
        raise ValueError('Invalid endpoint pairs')
    distance = np.linalg.norm(b - a, axis=-1)
    arc = direction(a[..., 1, :] - a[..., 0, :],
                    b[..., 1, :] - b[..., 0, :], minimum)
    return np.where(w > 0, distance, np.nan), np.where(w.min(-1) > 0, arc, np.nan)
