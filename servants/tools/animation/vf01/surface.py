"""Offline screened Poisson deformation and local rotation fitting."""

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu


def graph(x, f, limits):
    a, b, c = x[f].transpose(1, 0, 2)
    ar = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    i = f.ravel()
    j = np.roll(f, -1, axis=1).ravel()
    k = np.roll(f, 1, axis=1).ravel()
    half = np.repeat(ar, 3)
    w = 0.5 * np.einsum("ij,ij->i", x[i] - x[k], x[j] - x[k]) / np.maximum(half, 1e-15)
    G = coo_matrix((w, (i, j)), shape=(len(x),) * 2).tocsr()
    G = G + G.T
    G.data = np.clip(G.data, *limits)
    return G, np.bincount(i, half / 6, minlength=len(x))


def factor(a):
    return splu(
        a.tocsc(),
        permc_spec="MMD_AT_PLUS_A",
        diag_pivot_thresh=0,
        options={"SymmetricMode": True},
    )


class Domain:
    """Factor a masked triangular domain. The adjacent ring stays pinned.

    The caller supplies rest vertices (world), faces, cotangent limits,
    per-vertex screening lengths and the weight field. Work in domain.ids order.
    """

    def __init__(self, q, domain, limits):
        if (
            not (0 < limits[0] <= limits[1])
            or domain.dtype != bool
            or domain.shape != (len(q.world),)
            or not domain.any()
        ):
            raise ValueError(
                "Expected a non-empty boolean vertex mask and positive ordered limits"
            )
        tri = q.faces[domain[q.faces].any(1)]
        self.ids, f = np.unique(tri.ravel(), return_inverse=True)
        self.xyz = q.world[self.ids]
        self.G, self.mass = graph(self.xyz, f.reshape(-1, 3), limits)
        self.L = diags(self.G.sum(1).A1) - self.G
        self.valid = domain[self.ids]

    def smooth(self, y, length):
        w = self.mass / length**2
        return factor(self.L + diags(w)).solve((y.T * w).T)

    def setup(self, t, relax, cutoff):
        """Prepare one linear solve for all poses with a common partition of unity."""
        if (
            t.ndim != 2
            or len(t) != len(self.ids)
            or not np.allclose(t.sum(1), 1)
            or cutoff < 0
            or relax.shape != self.valid.shape
        ):
            raise ValueError("Invalid partition or screening parameters")
        hard = self.valid & (relax > cutoff)
        j = self.j = np.flatnonzero(hard)
        if not len(j):
            raise ValueError("No movable vertices")
        self.pin = self.mass[j] / relax[j] ** 2
        self.solve = factor(self.L[j][:, j] + diags(self.pin))
        self.b = np.flatnonzero(~hard)
        self.bound = self.G[j][:, self.b].tocsr()
        Q = self.G[j].tocsr()
        i, k = Q.nonzero()
        edge = (self.xyz[j[i]] - self.xyz[k]) * Q.data[:, None] * 0.5
        self.sums = np.stack(
            [
                np.stack(
                    [
                        np.bincount(i, r, minlength=len(j))
                        for r in (edge * (p[j[i]] + p[k])[:, None]).T
                    ],
                    axis=-1,
                )
                for p in t.T
            ]
        )

    def reconstruct(self, anchors, rotations):
        if rotations.shape != (len(self.sums), 3, 3) or anchors.shape != self.xyz.shape:
            raise ValueError("Wrong anchor or rotation dimensions")
        v = self.bound @ anchors[self.b] + self.pin[:, None] * anchors[self.j]
        for E, R in zip(self.sums, rotations):
            v += E @ R.T
        return self.solve.solve(v)


def local_setup(d):
    G = d.G.tocsr()
    i, j = G.nonzero()
    edge = d.xyz[i] - d.xyz[j]
    d.grad = []
    for a in edge.T:
        g = G.copy()
        g.data *= a
        d.grad.append(diags(g.sum(1).A1) - g)
    d.A = d.G[d.j].tocsr()
    i, j = d.A.nonzero()
    d.edge = d.xyz[d.j[i]] - d.xyz[j]
    d.ops = []
    for c in d.edge.T:
        g = d.A.copy()
        g.data *= c * 0.5
        d.ops.append((g, g.sum(1).A1))


def refine(d, p, anchors, n):
    """Run local/global as-rigid-as-possible iterations with fixed anchors."""
    v = anchors.copy()
    v[d.j] = p
    prior = d.bound @ anchors[d.b] + d.pin[:, None] * anchors[d.j]
    for _ in range(n):
        cov = np.stack([g @ v for g in d.grad], axis=2)
        U, _S, V = np.linalg.svd(cov)
        U[:, :, 2] *= np.sign(np.linalg.det(U) * np.linalg.det(V))[:, None]
        rot = U @ V
        t = prior.copy()
        for j, (g, sums) in enumerate(d.ops):
            t += g @ rot[:, :, j] + sums[:, None] * rot[d.j, :, j]
        v[d.j] = d.solve.solve(t)
    return v[d.j]
