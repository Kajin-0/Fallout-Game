"""Orthogonal surface profiles of registered meshes. Inputs use one unit system."""
import numpy as np


def sections(height, depth, stations, radius, trim=3, minimum=5):
    """Sample trimmed exterior limits without filling unsupported stations."""
    h, d = np.asarray(height), np.asarray(depth)
    if h.ndim != 1 or h.shape != d.shape or radius <= 0 or not 0 <= trim < 50:
        raise ValueError("Need paired vectors, a positive span and valid trim")
    valid = np.isfinite(h) & np.isfinite(d)
    rows = []
    for level in stations:
        vals = d[valid & (abs(h - level) < radius)]
        if len(vals) >= minimum:
            low, high = np.percentile(vals, [trim, 100 - trim])
            rows.append((level, low, (low + high) / 2, high))
    return np.asarray(rows, dtype=float).reshape(-1, 4)


def axis_profile(samples, lower, upper, pivot, span):
    """Signed projected shaft inclinations and exterior offsets at a pivot.

    Intervals are heights. Positive depth is anterior. The result describes
    silhouette centerlines, which can differ from the axes of internal bones.
    """
    z, rear, middle, front = np.asarray(samples).T
    height, depth = pivot
    fits = []
    for lo, hi in (lower, upper):
        use = (z >= lo) & (z <= hi)
        if len(np.unique(z[use])) < 3:
            raise ValueError("Need three distinct stations per shaft")
        fits.append(np.polyfit(z[use] - height, middle[use] - depth, 1))
    near = abs(z - height) < span
    if not near.any():
        raise ValueError("No stations at pivot")
    return (np.rad2deg(np.arctan(fits[0][0])), -np.rad2deg(np.arctan(fits[1][0])),
            *(col[near].mean() - depth for col in (rear, middle, front)),
            fits[0][1], fits[1][1])


def rear_grid(vertices, faces, lateral, levels, plane):
    """Orthographic rear depths by triangle intersection, NaN outside the mesh.

    Supply preselected exterior triangles in a common local frame. A sum of
    positive depths times cell area estimates an envelope behind a plane.
    This cannot infer enclosed volume, soft tissue or hidden garment layers.
    """
    v = np.asarray(vertices, dtype=float)
    a, b, c = v[np.asarray(faces)].transpose(1, 0, 2)
    u, w = b - a, c - a
    det = u[:, 0] * w[:, 2] - w[:, 0] * u[:, 2]
    valid = np.flatnonzero(det != 0)
    xs, zs = np.asarray(lateral), np.asarray(levels)
    out = np.full((len(zs), len(xs)), np.nan)
    bounds = np.minimum(np.minimum(a, b), c), np.maximum(np.maximum(a, b), c)
    for j, z in enumerate(zs):
        i = valid[(bounds[0][valid, 2] <= z) & (bounds[1][valid, 2] >= z)]
        row, col = np.where((bounds[0][i, 0, None] <= xs) & (bounds[1][i, 0, None] >= xs))
        k = i[row]
        dx, dz = xs[col] - a[k, 0], z - a[k, 2]
        s = (dx * w[k, 2] - dz * w[k, 0]) / det[k]
        t = (dz * u[k, 0] - dx * u[k, 2]) / det[k]
        inside = (s >= -1e-10) & (t >= -1e-10) & (s + t <= 1 + 1e-10)
        y = a[k, 1] + s * u[k, 1] + t * w[k, 1]
        np.fmax.at(out[j], col[inside], plane - y[inside])
    return out
