"""Transfer corresponding surface samples between moving local frames."""

import numpy as np
from scipy.sparse import csr_matrix

from gate_relief import Diffusion


def target_offset(points, old_frame, current, new_frame, limit):
    """Return a bounded residual in world axes. Each frame is (origin, basis).

    Columns of each orthonormal basis point along the observer's local axes.
    No alignment is estimated from surface points.
    """
    if limit <= 0:
        raise ValueError("expected a positive residual scale")
    src, left = old_frame
    dst, right = new_frame
    residual = (points-src) @ left @ right.T + (dst-current)
    return residual / np.sqrt(1+np.sum(residual**2, axis=1, keepdims=True)/limit**2)


class PatchTransport:
    """Smooth deformation over a material patch while carrying its rest relief.

    Estimate the rotation at each sample from averaged triangle gradients.
    A screened surface filter separates detail from the large-scale shape.
    Restore that detail in the moving frame to avoid smoothing the seam away.
    """
    def __init__(self, rest, triangles, radius, weight):
        if radius <= 0 or np.any((weight < 0) | (weight > 1)):
            raise ValueError("invalid patch")
        active = weight > 0
        op = self.op = Diffusion(rest, triangles, radius, active)
        self.weight = weight[op.ids, None]
        self.detail = -op.displacements(rest, 0.)
        cells = triangles[active[triangles].any(1)]
        a, b, c = rest[cells].transpose(1, 0, 2)
        area = np.linalg.norm(np.cross(b-a, c-a), axis=1)
        good = area > 1.e-12
        self.cells = cells[good]
        self.inverse = np.linalg.pinv(np.stack((b-a, c-a), axis=1)[good])
        count = len(self.cells)
        rows = self.cells.ravel()
        self.scatter = csr_matrix((np.repeat(area[good], 3),
                                   (rows, np.repeat(np.arange(count), 3))),
                                  shape=(len(rest), count))
        self.mass = np.maximum(self.scatter.sum(axis=1).A1[:, None], 1.e-16)

    def apply(self, pose):
        a, b, c = pose[self.cells].transpose(1, 0, 2)
        grad = self.inverse @ np.stack((b-a, c-a), axis=1)
        tangent = self.scatter @ grad.reshape(-1, 9) / self.mass
        op = self.op
        local = tangent[op.ids] + op.displacements(tangent, 0.)
        u, _, vh = np.linalg.svd(local.reshape(-1, 3, 3))
        u[:, :, 2] *= np.linalg.det(u @ vh)[:, None]
        relief = np.einsum("ij,ijk->ik", self.detail, u @ vh)
        result = pose.copy()
        result[op.ids] += self.weight * (op.displacements(pose, 0.) + relief)
        return result
