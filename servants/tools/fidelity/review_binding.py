"""Bind-space diagnostics and local garment adjustments for offline reviews."""
import numpy as np


def smooth(a, b, values):
    """Smooth, compact ramp with flat tangents at its boundaries."""
    if b <= a:
        raise ValueError("Increasing interval required")
    t = np.clip((np.asarray(values) - a) / (b - a), 0, 1)
    return t * t * (3 - 2*t)


def validate_skin(vertices, triangles, weights, bind):
    """Reject malformed buffers before measuring or posing a skin."""
    v, f, w, b = map(np.asarray, (vertices, triangles, weights, bind))
    if (not len(v) or not len(f) or v.shape != (len(v), 3)
            or f.shape != (len(f), 3) or not np.issubdtype(f.dtype, np.integer)
            or f.min() < 0 or f.max() >= len(v)):
        raise ValueError("Invalid geometry")
    if w.shape != (len(v), len(b)) or b.shape != (len(b), 4, 4):
        raise ValueError("Incompatible skin and joint arrays")
    if not all(np.isfinite(x).all() for x in (v, w, b)):
        raise ValueError("Nonfinite data")
    if w.min() < -1e-7 or np.max(abs(w.sum(axis=1) - 1)) > 1e-5:
        raise ValueError("Invalid skin weights")
    r = b[:, :3, :3]
    if (np.min(np.linalg.det(r)) <= 0
            or np.max(abs(r.transpose(0, 2, 1) @ r - np.eye(3))) > 3e-5
            or np.max(abs(b[:, 3] - [0, 0, 0, 1])) > 1e-6):
        raise ValueError("Expected rigid bind matrices")


def slide_sections(points, start, end, start_shift, end_shift, limits=(0, 1)):
    """Move cross sections between joint anchors with no radial scaling."""
    axis = np.asarray(end) - start
    if axis @ axis < 1e-12:
        raise ValueError("Coincident anchors")
    t = (points - start) @ axis / (axis @ axis)
    t = smooth(*limits, t)[:, None]
    return (1 - t)*np.asarray(start_shift) + t*np.asarray(end_shift)


def geometry_deltas(reference, pose, faces):
    """Face area ratios, edge extension and signed volume of a closed surface."""
    def shape(v):
        a, b, c = v[faces].astype(float).transpose(1, 0, 2)
        norm = np.cross(b-a, c-a)
        volume = np.einsum('ij,ij->', a, norm)/6
        length = np.stack([np.linalg.norm(i-j, axis=1)
                           for i, j in ((a, b), (b, c), (c, a))], axis=1)
        return np.linalg.norm(norm, axis=1), length, volume

    a, e, v = shape(reference)
    b, f, u = shape(pose)
    return (np.divide(b, a, out=np.ones_like(a), where=a > 1e-12),
            np.divide(f, e, out=np.ones_like(e), where=e > 1e-6)-1,
            u/v if abs(v) > 1e-12 else None)
