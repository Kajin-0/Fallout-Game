"""Geometry checks and local rotations for non-destructive rig studies."""
import numpy as np
from scipy.spatial.transform import Rotation


def direction(v):
    size = np.linalg.norm(v)
    if not np.isfinite(size) or size < 1e-9:
        raise ValueError('Undefined rotation axis')
    return np.asarray(v) / size


def arc(a, b):
    """Shortest rotation from a to b, with no additional axial twist."""
    a, b = direction(a), direction(b)
    c = np.cross(a, b)
    if a @ b < -.999999:
        raise ValueError('Ambiguous half turn')
    return Rotation.from_quat([*c, 1 + a @ b]).as_matrix()


def turn_chain(frames, indices, axis, degrees):
    """Rotate a set of descendants about the first pivot, in world space."""
    if len(set(indices)) != len(indices):
        raise ValueError('Repeated joint')
    out = np.asarray(frames, dtype=float).copy()
    pivot = out[indices[0], :3, 3].copy()
    r = Rotation.from_rotvec(direction(axis) * np.radians(degrees)).as_matrix()
    for i in indices:
        out[i, :3, 3] = pivot + r @ (out[i, :3, 3] - pivot)
        out[i, :3, :3] = r @ out[i, :3, :3]
    return out


def swivel(frames, i, degrees):
    """Rotate a consecutive two-link chain without displacing its end effector."""
    return turn_chain(frames, [i, i + 1],
                      frames[i + 2, :3, 3] - frames[i, :3, 3], degrees)


def length_errors(before, after, parents):
    """Absolute changes from the supplied control pose, omitting the root."""
    if len(before) != len(after) or len(parents) != len(before):
        raise ValueError('Different hierarchies')
    p = np.array(parents[1:], dtype=int)
    if np.any(p < 0) or np.any(p >= np.arange(1, len(before))):
        raise ValueError('Expected parent-first order')

    def lengths(m):
        pos = np.asarray(m)[:, :3, 3]
        return np.linalg.norm(pos[1:] - pos[p], axis=1)
    return np.abs(lengths(before) - lengths(after))


def shift_sections(vertices, blend, offset):
    """Apply a smooth section translation, preserving protected rigid groups."""
    weight = np.asarray(blend)
    offset = np.asarray(offset)
    if (weight.shape != (len(vertices),) or offset.shape != (3,)
            or not np.isfinite(offset).all() or not np.isfinite(weight).all()
            or np.any((weight < 0) | (weight > 1))):
        raise ValueError('Invalid displacement')
    return vertices + weight[:, None] * offset


def validate_motion_grid(rows, subjects, versions, keys, midpoints, held):
    """Reject incomplete replays, including missing or unexpected socket data."""
    groups = tuple(map(tuple, (subjects, versions, keys, midpoints)))
    for group in groups[:3]:
        if not group or len(set(group)) != len(group):
            raise ValueError('Expected nonempty distinct entries')
    subjects, versions, keys, midpoints = groups
    samples = dict.fromkeys(keys, 'key')
    samples.update(dict.fromkeys(midpoints, 'mid'))
    held = set(held)
    if len(samples) != len(keys) + len(midpoints) or not held.issubset(samples):
        raise ValueError('Inconsistent sample identifiers')
    unseen = {(s, v, t) for s in subjects for v in versions for t in samples}
    for row in rows:
        t = row['pose']
        cell = row['model'], row['version'], t
        if cell not in unseen or samples[t] != row['sample']:
            raise ValueError(f'Unexpected or duplicate sample {cell}')
        unseen.remove(cell)
        value = row['muzzle_error_mm']
        if (t in held) != (value != ''):
            raise ValueError(f'Unexpected socket status {cell}')
        if value != '' and not (0 <= float(value) < np.inf):
            raise ValueError(f'Invalid socket distance {cell}')
    if unseen:
        raise ValueError(f'Missing {len(unseen)} samples')
