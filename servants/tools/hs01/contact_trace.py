"""Read-only surface tracking for same-topology paired motion diagnostics."""
import numpy as np


def support_step(start, end, *, floor=0., tolerance=.006):
    """Measure in-plane travel of the same near-floor samples at both times.

    Return the count and median / upper percentile, in input units. Exclude
    points penetrating below the tolerance band. A missing contact set has
    unknown travel. This is actor-space motion unless the caller supplies
    registered world coordinates.
    """
    a = np.asarray(start, dtype=float)
    b = np.asarray(end, dtype=float)
    if a.shape != b.shape or a.ndim != 2 or a.shape[1] != 3:
        raise ValueError("expected corresponding xyz samples")
    if not np.isfinite([a, b]).all() or not np.isfinite([floor, tolerance]).all() or tolerance < 0:
        raise ValueError("invalid support plane or coordinates")
    common = (abs(a[:, 2]-floor) <= tolerance) & (abs(b[:, 2]-floor) <= tolerance)
    step = np.linalg.norm(b[common, :2]-a[common, :2], axis=1)
    if not len(step):
        return 0, None, None
    return len(step), *np.percentile(step, [50, 95])


def bracket(angle, sequence, time, max_lag):
    """Nearest bracketing sample pair in a time window, without extrapolation.

    Caller splits phases at reversals. A constant interval is accepted
    only on an exact match. Returns None when the angle is unsupported.
    """
    x = np.asarray(sequence, dtype=float)
    if x.ndim != 1 or not np.isfinite(x).all():
        raise ValueError("expected finite scalar sequence")
    if not np.isfinite([angle, time, max_lag]).all() or max_lag < 0:
        raise ValueError("invalid query")
    hits = [(abs(i-time), i, i, 0.) for i in np.flatnonzero(x == angle)]
    for i, (a, b) in enumerate(zip(x, x[1:])):
        if min(a, b) < angle < max(a, b):
            u = (angle-a)/(b-a)
            hits.append((abs(i+u-time), i, i+1, u))
    if not hits:
        return None
    lag, i, j, u = min(hits)
    return (int(i), int(j), float(u)) if lag <= max_lag else None
