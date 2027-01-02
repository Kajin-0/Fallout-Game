"""Offline comparisons of wrist posture and carried load in one actor's frame."""
import numpy as np


def unit(v):
    a = np.asarray(v, float)
    if a.shape[-1:] != (3,) or not np.isfinite(a).all():
        raise ValueError("Expected finite spatial vectors")
    size = np.linalg.norm(a, axis=-1, keepdims=True)
    if np.any(size < 1e-9):
        raise ValueError("Missing landmark separation")
    return a / size


def palm_axes(distal, thumbward):
    """Build a triad from the central knuckle and the radial side of the palm.

    The cross product has opposite anatomical signs on the two hands.
    """
    a = unit(distal)
    normal = unit(np.cross(unit(thumbward), a))
    return np.stack([a, np.cross(a, normal), normal], axis=-1)


def wrist(forearm, frame):
    """Bend, signed side deviation and out-of-plane angle in degrees.

    Signs specify the distal direction relative to the incoming forearm.
    The last two angles are projections, not additive Euler coordinates.
    """
    a = np.asarray(frame, float)
    if a.shape[-2:] != (3, 3) or not np.allclose(
            a.swapaxes(-1, -2) @ a, np.eye(3), atol=1e-7, rtol=0):
        raise ValueError("Expected orthonormal palm axes")
    x, y, z = np.moveaxis(np.einsum('...j,...jk->...k', unit(forearm), a), -1, 0)
    return np.rad2deg(np.stack([np.arctan2(np.hypot(y, z), x),
                                np.arctan2(-y, x), np.arctan2(-z, x)], axis=-1))


def lateral(point, origin, right):
    """Signed lateral displacement, independent of camera, translation and yaw."""
    d = np.asarray(point, float) - np.asarray(origin, float)
    if d.shape[-1:] != (3,) or not np.isfinite(d).all():
        raise ValueError("Missing load or body origin")
    return np.sum(d * unit(right), axis=-1)


def register(previous, original, record, pages, replay, delta):
    """Preserve the verified skin, prop and event gates on the new take."""
    from female_tracks import register as checked
    from vault_female import require
    item, path = checked(previous, original, record, pages, replay, delta)
    require('/issue-vf04-r02-' in item['src'], 'Unexpected source namespace')
    item['src'] = item['src'].replace('/issue-vf04-r02-', '/issue-vf04-r03-')
    return item, path


def hand_phase(held, index, action, supporting):
    """Classify the tracked hand using actual contacts and adjacent poses."""
    if not 0 <= index < len(held):
        raise ValueError("Missing pose")
    if held[index]:
        return 'support' if supporting else 'primary'
    if index + 1 < len(held) and held[index + 1]:
        return 'regrip'
    if index and held[index - 1]:
        return 'release'
    if action in ('Dodge', 'Burst', 'Single', 'Flame', 'Launch', 'Raise', 'Lower'):
        return 'guard'
    if action in ('Walk', 'Slash', 'Thrust', 'Throw', 'Swing'):
        return 'counterbalance'
    return 'relaxed'


def angular_steps(rotations, loop=False):
    """World rotation vectors in degrees per displayed step, including optional wrap."""
    from scipy.spatial.transform import Rotation
    a = np.asarray(rotations, float)
    if (a.ndim != 3 or a.shape[1:] != (3, 3) or not len(a) or
            not np.allclose(a.swapaxes(1, 2) @ a, np.eye(3), atol=1e-7, rtol=0)
            or (np.linalg.det(a) < 0).any()):
        raise ValueError("Expected proper rotations")
    if loop:
        a = np.concatenate([a, a[:1]])
    if len(a) == 1:
        return np.empty((0, 3))
    return Rotation.from_matrix(a[1:] @ a[:-1].swapaxes(1, 2)).as_rotvec(degrees=True)
