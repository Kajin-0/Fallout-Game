"""Offline, single-joint isolation relative to a matched parent pose."""

import numpy as np
from scipy.spatial.transform import Rotation

from .bending import Extension


def neutral_joint(pose, rest, parent, joint, bind_point):
    """Remove only the joint's relative rotation and keep its current world pivot.

    Matrices map bind points to world coordinates. The rest pose may have
    nonidentity rotations and offsets. The caller handles any descendants.
    """
    pivot = np.asarray(bind_point, dtype=float)
    if (
        pose.ndim != 3
        or pose.shape[1:] != (4, 4)
        or pose.shape != rest.shape
        or pivot.shape != (3,)
        or parent == joint
        or not (0 <= parent < len(pose) and 0 <= joint < len(pose))
    ):
        raise ValueError("Invalid joint, pose bank or bind pivot")
    out = np.asarray(pose, dtype=float).copy()
    point = out[joint, :3, :3] @ pivot + out[joint, :3, 3]
    basis = out[parent, :3, :3] @ rest[parent, :3, :3].T @ rest[joint, :3, :3]
    out[joint, :3, :3] = basis
    out[joint, :3, 3] = point - basis @ pivot
    return out


def expand_guard(faces, core, layers):
    """Grow whole topological rings on a copy of a rigid vertex mask."""
    if (
        faces.dtype.kind not in "iu"
        or core.dtype != bool
        or core.ndim != 1
        or not isinstance(layers, int)
        or layers < 0
        or faces.ndim != 2
        or faces.shape[1] != 3
        or np.any(faces < 0)
        or np.any(faces >= len(core))
    ):
        raise ValueError("Invalid topology or layer count")
    m = core.copy()
    for _ in range(layers):
        m[faces[m[faces].any(1)]] = True
    return m


class JointStrip:
    """Solve a rotating strip between rigid and parent-following boundaries.

    Inputs are in domain order and in one rest coordinate frame. The free
    region must exclude the rigid guard. The nonrigid pins should have zero
    influence. Pass a parent-following control surface for each pose.
    """

    def __init__(self, domain, guard, influence, bending, relief):
        if (
            guard.dtype != bool
            or guard.shape != domain.valid.shape
            or influence.shape != guard.shape
            or np.any(guard & domain.valid)
            or not np.all((0 <= influence) & (influence <= 1))
            or not np.array_equal(influence[~domain.valid], guard[~domain.valid])
        ):
            raise ValueError("Inconsistent pin partition or weights")
        self.domain = domain
        self.guide = Extension(domain, *bending)
        self.detail = Extension(domain, *relief)
        self.guard = guard.copy()
        self.weights = influence[:, None].copy()

    def solve(self, control, pivot, relative, steps, detail_steps):
        """Return only free vertices, in domain order, for a proper relative rotation."""
        d = self.domain
        if (
            control.shape != d.xyz.shape
            or np.shape(relative) != (3, 3)
            or np.shape(pivot) != (3,)
        ):
            raise ValueError(
                "Expected domain-sized positions, one pivot and one rotation"
            )
        if (
            not np.allclose(relative.T @ relative, np.eye(3), atol=1.0e-7)
            or not np.linalg.det(relative) > 0
        ):
            raise ValueError("Expected a proper rotation")
        rv = Rotation.from_matrix(relative).as_rotvec()
        if not np.any(rv):
            return control[d.valid].copy()
        rot = Rotation.from_rotvec(rv * self.weights).as_matrix()
        goal = np.einsum("nij,nj->ni", rot, d.xyz - pivot) + pivot
        goal += (control - d.xyz) * (1 - self.weights)
        goal[~(d.valid | self.guard)] = control[~(d.valid | self.guard)]

        # Extend the rotating constraint and retain pose-dependent arm motion.
        # Subtract the zero-angle solution for the same control at loaded poses.
        def fit(pose, R):
            p = pose.copy()
            p[d.valid] = self.guide.fit(p, R, steps)
            return self.detail.fit(p, self.guide.rotations(p), detail_steps)

        moved = fit(goal, rot)
        if np.array_equal(control, d.xyz):
            return moved
        origin = d.xyz + (control - d.xyz) * (1 - self.weights)
        origin[~(d.valid | self.guard)] = control[~(d.valid | self.guard)]
        return control[d.valid] + (
            moved - fit(origin, np.broadcast_to(np.eye(3), rot.shape))
        )
