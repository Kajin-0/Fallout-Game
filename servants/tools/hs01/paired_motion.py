"""Read-only checks and retarget helpers for a shared movement comparison."""
import numpy as np
from scipy.spatial.transform import Rotation


def shared_center(child, parent):
    """Recover a moving joint from two tracks of global skin transforms.

    Each transform maps a bind point to world coordinates. Two segments
    sharing the same point constrain its three bind-space coordinates.
    A pure hinge alone leaves one component unobservable.
    """
    a, b = (np.asarray(t, dtype=np.float64) for t in (child, parent))
    if a.shape != b.shape or a.ndim != 3 or a.shape[1:] != (3, 4):
        raise ValueError("expected matched frames of 3 by 4")
    d = a - b
    center, _, rank, values = np.linalg.lstsq(
        d[:, :, :3].reshape(-1, 3), -d[:, :, 3].ravel(), rcond=None)
    if rank < 3 or values[-1] < 1.e-7 * values[0]:
        raise ValueError("joint center is underdetermined")
    track = a[:, :, :3] @ center + a[:, :, 3]
    error = np.linalg.norm(d[:, :, :3] @ center + d[:, :, 3], axis=1)
    return track, error.max(), values


def unit(x):
    mag = np.linalg.norm(x)
    if mag < 1.e-10:
        raise ValueError("degenerate direction")
    return x / mag


def around(axis, degrees):
    return Rotation.from_rotvec(np.deg2rad(degrees) * unit(axis)).as_matrix()


def hinge_direction(proximal, distal_hint, degrees):
    """Keep the bend in the chosen half-plane, independent of bone lengths."""
    u = unit(proximal)
    tangent = unit(distal_hint - u * (u @ distal_hint))
    a = np.deg2rad(degrees)
    return np.cos(a) * u + np.sin(a) * tangent


def joint_residual(positions, orientations, parents, local):
    """Maximum offset error in a parent frame and segment length error."""
    v = positions[1:] - positions[parents[1:]]
    actual = np.einsum('kji,kj->ki', orientations[parents[1:]], v)
    delta = np.linalg.norm(actual - local, axis=1)
    length = np.linalg.norm(actual, axis=1) - np.linalg.norm(local, axis=1)
    return delta.max(), np.abs(length).max()
