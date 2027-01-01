"""Offline mesh checks and glTF corner conversion for separate skinned shells."""

import numpy as np


def check_closed(points, faces):
    """Check orientation, connectedness and edge incidence on welded indices."""
    from scipy.sparse import csr_matrix
    from scipy.sparse.csgraph import connected_components

    p = np.asarray(points, dtype=float)
    f = np.asarray(faces)
    n = len(p)
    if (
        p.shape != (n, 3)
        or not np.isfinite(p).all()
        or f.ndim != 2
        or f.shape[1] != 3
        or f.dtype.kind not in "iu"
        or not len(f)
        or f.max() >= n
        or f.min() < 0
    ):
        raise ValueError("Invalid shell")
    a, b, c = p[f].transpose(1, 0, 2)
    cross = np.cross(b - a, c - a)
    areas = np.linalg.norm(cross, axis=1)
    if not np.all(areas > 0):
        raise ValueError("Degenerate triangle")
    u = f.ravel().astype(np.int64)
    v = np.roll(f, 1, 1).ravel().astype(np.int64)
    e = np.minimum(u, v) * n + np.maximum(u, v)
    order = np.argsort(e, kind="stable")
    s = e[order]
    if (
        len(s) % 2
        or np.any(s[::2] != s[1::2])
        or np.any(s[2::2] == s[::2][:-1])
        or np.any(u[order[::2]] != v[order[1::2]])
    ):
        raise ValueError("Unpaired or misoriented edges")
    graph = csr_matrix((np.ones(len(u), dtype=np.int8), (u, v)), shape=(n, n))
    if connected_components(graph, directed=False, return_labels=False) != 1:
        raise ValueError("Disconnected shell or unused points")
    # Each vertex needs a single oriented link cycle, even at a pinch point.
    nxt = np.empty(len(u), np.int64)
    nxt[order[::2]] = order[1::2]
    nxt[order[1::2]] = order[::2]
    nxt = nxt // 3 * 3 + (nxt % 3 + 1) % 3
    valence = np.bincount(u, minlength=n)
    first = np.empty(n, np.int64)
    first[u] = np.arange(len(u))
    cursor = first.copy()
    counts = np.zeros(n, int)
    active = np.arange(n)
    while len(active):
        cursor[active] = nxt[cursor[active]]
        counts[active] += 1
        active = active[cursor[active] != first[active]]
    if not np.array_equal(counts, valence):
        raise ValueError("Disconnected vertex fan")
    volume = float(np.einsum("ij,ij->", a - p.mean(0), cross) / 6)
    if volume <= 0:
        raise ValueError("Inward or empty shell")
    return {
        "vertices": n,
        "edges": len(u) // 2,
        "triangles": len(f),
        "volume": volume,
        "area": float(areas.sum() * 0.5),
        "minimum_area": float(areas.min() * 0.5),
    }


def split_corners(faces, uv):
    """Return the source ids, UVs and draw indices without merging UV seams."""
    f = np.asarray(faces)
    t = np.ascontiguousarray(uv, dtype="<f4")
    if (
        f.ndim != 2
        or f.shape[1] != 3
        or f.dtype.kind not in "iu"
        or f.min() < 0
        or f.max() >= 2**32
        or t.shape != (*f.shape, 2)
        or not np.isfinite(t).all()
    ):
        raise ValueError("Invalid UV corners")
    k = np.empty((f.size, 3), dtype="<u4")
    k[:, 0] = f.ravel()
    k[:, 1:] = t.reshape(-1, 2).view("<u4")
    _, start, draw = np.unique(
        k.view("V12").ravel(), return_index=True, return_inverse=True
    )
    return (
        f.ravel()[start],
        t.reshape(-1, 2)[start],
        draw.reshape(f.shape).astype("<u4"),
    )


def pack_weights(weights):
    """Select and normalize the four strongest nonnegative joint influences."""
    w = np.asarray(weights, dtype=np.float64)
    if (
        w.ndim != 2
        or not 1 <= w.shape[1] <= 65536
        or not np.isfinite(w).all()
        or np.any(w < 0)
        or np.any(w.sum(1) <= 0)
    ):
        raise ValueError("Invalid skin weights")
    ids = np.argsort(-w, axis=1, kind="stable")[:, :4]
    a = np.take_along_axis(w, ids, axis=1)
    a /= a.sum(1, keepdims=True)
    pad = ((0, 0), (0, 4 - ids.shape[1]))
    return np.pad(ids, pad).astype("<u2"), np.pad(a, pad).astype("<f4")
