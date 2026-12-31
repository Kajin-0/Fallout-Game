"""Measure fold angles on interior edges of a consistently wound material patch."""
import numpy as np


def hinges(faces):
    """Return incident triangle IDs and edges, excluding open and nonmanifold edges."""
    faces = np.asarray(faces)
    if faces.ndim != 2 or faces.shape[1] != 3 or faces.dtype.kind not in 'iu':
        raise ValueError("Expected integer triangle indices")
    if (faces < 0).any() or (faces == np.roll(faces, 1, axis=1)).any():
        raise ValueError("Invalid vertex indices")
    edges = faces[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    keys = np.sort(edges, axis=1)
    order = np.lexsort(keys.T)
    same = np.all(np.diff(keys[order], axis=0) == 0, axis=1)
    runs = np.flatnonzero(np.diff(np.r_[False, same, False]))
    first = runs[::2][np.diff(runs.reshape(-1, 2), axis=1).ravel() == 1]
    ids = order[first[:, None] + np.arange(2)]
    if (edges[ids[:, 0]] != edges[ids[:, 1], ::-1]).any():
        raise ValueError("Inconsistent winding on shared edge")
    return ids // 3, edges[ids[:, 0]]


def crease_angles(points, faces, incident):
    """Unsigned dihedral change of normal in degrees. Degenerate faces yield NaN."""
    a, b, c = np.asarray(points, dtype=float)[faces].transpose(1, 0, 2)
    normals = np.cross(b - a, c - a)
    size = np.linalg.norm(normals, axis=1, keepdims=True)
    normals /= np.where(size > 0, size, np.nan)
    left, right = normals[incident].transpose(1, 0, 2)
    return np.degrees(np.arctan2(np.linalg.norm(np.cross(left, right), axis=1),
                                 np.sum(left * right, axis=1)))
