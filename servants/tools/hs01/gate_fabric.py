"""Rest-area strain redistribution for a local garment patch in metres."""

import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import splu


class MaterialSlide:
    """Relax the material metric, keeping the border and broad form anchored.

    Work in each triangle's orthonormal rest plane. A screened least-squares
    solve reconciles target gradients at shared vertices. Reduce normal motion
    so that a stretched hinge can borrow cloth from its neighbours without
    flattening the underlying form. No contact, timeline or view inputs.
    """

    def __init__(self, rest, faces, movable, radius):
        if radius <= 0 or not np.any(movable):
            raise ValueError("missing support")
        ids = self.ids = np.flatnonzero(movable)
        f = faces[movable[faces].any(1)]
        a, b, c = rest[f].transpose(1, 0, 2)
        e, h = b-a, c-a
        length = np.linalg.norm(e, axis=1)
        twice = np.linalg.norm(np.cross(e, h), axis=1)
        ok = (length > 1.e-8) & (twice > 1.e-12)
        f, u, area2 = f[ok], length[ok], twice[ok]
        if not len(f):
            raise ValueError("degenerate support")
        v = (e[ok]*h[ok]).sum(1)/u
        # Rows are material derivatives along and perpendicular to edge AB.
        x = np.stack((-1/u, 1/u, np.zeros_like(u)), axis=1)
        y = np.stack((v-u, -v, u), axis=1)/area2[:, None]
        cols = np.repeat(f, 2, axis=0).ravel()
        rows = np.repeat(np.arange(len(f)*2), 3)
        self.gradient = g = csr_matrix(
            (np.stack((x, y), axis=1).ravel(), (rows, cols)),
            shape=(len(f)*2, len(rest)))
        self.adjoint = (g[:, ids].T @ diags(np.repeat(area2, 2))).tocsr()
        mass = np.bincount(f.ravel(), np.repeat(area2/3, 3), minlength=len(rest))
        if (mass[ids] <= 0).any():
            raise ValueError("unreferenced vertex")
        self.gather = csr_matrix(
            (np.ones(f.size), (f.ravel(), np.repeat(np.arange(len(f)), 3))),
            shape=(len(rest), len(f)))[ids]
        lap = self.adjoint @ g[:, ids] + diags(mass[ids]/radius**2)
        self.solve = splu(lap.tocsc()).solve
        self.area2 = area2

    def delta(self, pose, slack=.07, normal_follow=.22):
        if not (0 <= slack < 1 and 0 <= normal_follow <= 1):
            raise ValueError("invalid material response")
        m = (self.gradient @ pose).reshape(-1, 2, 3)
        u, s, vh = np.linalg.svd(m, full_matrices=False)
        # Gentle on the concave side. Folds are allowed to close.
        d = np.clip(s, 1-slack, 1+slack)-s
        d *= np.where(d > 0, .53, 1.)
        rhs = self.adjoint @ ((u*d[:, None, :]) @ vh).reshape(-1, 3)
        dx = self.solve(rhs)
        n = self.gather @ (np.cross(m[:, 0], m[:, 1])*self.area2[:, None])
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1.e-15)
        return dx-(1-normal_follow)*n*(dx*n).sum(1, keepdims=True)
