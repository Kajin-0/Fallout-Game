"""Differential-coordinate extension of moving boundary data."""

import numpy as np
from scipy.sparse import diags

from .surface import factor


class Extension:
    """Extend target motion across a rest-space Domain with hard boundary pins."""

    def __init__(self, domain, bend, tether):
        d = domain
        self.domain = d
        bend, tether = (
            np.broadcast_to(np.asarray(x, float), d.valid.shape) for x in (bend, tether)
        )
        if not np.all(
            np.isfinite(bend) & (bend >= 0) & np.isfinite(tether) & (tether > 0)
        ):
            raise ValueError("Expected nonnegative bend and positive screening lengths")
        self.fixed = np.flatnonzero(~d.valid)
        self.free = np.flatnonzero(d.valid)
        self.ids = d.ids[self.free]
        self.lap = d.L
        mass = np.maximum(d.mass, 1.0e-14)
        # Factor a tensioned thin-plate energy on a triangular surface.
        self.diff = self.lap.T @ diags((bend**2) / mass)
        self.w = mass / tether**2
        a = self.lap + self.diff @ self.lap + diags(self.w)
        self.bound = a[self.free][:, self.fixed]
        self.solver = factor(a[self.free][:, self.free])
        self.prepare_frames(d)
        self.i, self.j = d.G.nonzero()
        self.dx = d.G.data[:, None] * (d.xyz[self.i] - d.xyz[self.j])
        self.co = d.L @ d.xyz

    def project(self, anchors, gradient, curvature):
        if any(
            x.shape != self.domain.xyz.shape for x in (anchors, gradient, curvature)
        ):
            raise ValueError("Expected domain-sized three-component fields")
        rhs = gradient + self.diff @ curvature + self.w[:, None] * anchors
        return self.solver.solve(rhs[self.free] - self.bound @ anchors[self.fixed])

    def prepare_frames(self, domain):
        i, j = domain.G.nonzero()
        self.grad = []
        for e in (domain.xyz[i] - domain.xyz[j]).T:
            a = domain.G.copy()
            a.data *= e
            self.grad.append(diags(a.sum(1).A1) - a)

    def rotations(self, v):
        cov = np.stack([g @ v for g in self.grad], axis=2)
        u, _, vh = np.linalg.svd(cov)
        u[:, :, 2] *= np.sign(np.linalg.det(u) * np.linalg.det(vh))[:, None]
        return u @ vh

    def fit(self, anchors, rotations, steps):
        """Return free vertices in ids order after a guided solve and local updates.

        Target positions and proper rotations use domain order. Rotations
        transport the undeformed surface gradient and curvature. Only free
        vertices can move during the alternating fits.
        """
        d = self.domain
        if (
            not isinstance(steps, int)
            or steps < 0
            or anchors.shape != d.xyz.shape
            or rotations.shape != (len(d.ids), 3, 3)
        ):
            raise ValueError("Invalid iteration count, anchors or rotation field")
        if (
            not np.isfinite(anchors).all()
            or not np.allclose(
                rotations @ rotations.swapaxes(1, 2), np.eye(3), atol=1.0e-6
            )
            or not (np.linalg.det(rotations) > 0).all()
        ):
            raise ValueError("Expected finite anchors and proper rotation matrices")
        p = anchors.astype(float, copy=True)
        R = rotations
        for k in range(steps + 1):
            grad = np.einsum("ijk,ik->ij", (R[self.i] + R[self.j]) * 0.5, self.dx)
            gradient = np.stack(
                [np.bincount(self.i, weights=r, minlength=len(R)) for r in grad.T], 1
            )
            curvature = np.einsum("ijk,ik->ij", R, self.co)
            p[d.valid] = self.project(anchors, gradient, curvature)
            if k < steps:
                R = self.rotations(p)
        return p[d.valid]
