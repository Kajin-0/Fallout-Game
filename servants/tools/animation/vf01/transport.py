"""Local, memoryless motion transport and conforming two-rail material seams."""

import numpy as np


def transport(points, rotation_vector, influence, steps):
    """Advect offsets in the moving frame. The caller restores world placement.

    The field returns attachment to that frame in [0,1]. Integrate the
    complementary angular velocity at the moving points, using midpoint
    samples. Exact endpoints preserve rigid and stationary material.
    """
    x = np.array(points, dtype=float, copy=True)
    r = np.asarray(rotation_vector, dtype=float)
    if (
        x.ndim != 2
        or x.shape[1] != 3
        or r.shape != (3,)
        or not isinstance(steps, int)
        or steps < 1
        or not np.all(np.isfinite(r))
        or not np.all(np.isfinite(x))
    ):
        raise ValueError("Invalid offsets, angular displacement or integration count")
    if not np.any(r):
        return x
    # Rotate about the fixed axis by a midpoint sample of the speed.
    angle = np.linalg.norm(r)
    axis = r / angle
    parallel = (x @ axis)[:, None] * axis
    v = x - parallel
    tangent = np.cross(v, axis)

    def place(a):
        return parallel + np.cos(a) * v + np.sin(a) * tangent

    def speed(p):
        w = np.asarray(influence(p))
        if w.shape != (len(p),) or not np.all((w >= 0) & (w <= 1)):
            raise ValueError("Invalid attachment field")
        return (angle / steps) * (1 - w[:, None])

    a = np.zeros((len(x), 1))
    for _ in range(steps):
        k = speed(place(a))
        a += speed(place(a + 0.5 * k))
    return np.where(a == 0, x, place(a))


class ContactBand:
    """Split only selected material crossings into two rails with a flexible web.

    Preserve source vertex ids. New nodes have independent coordinates with
    exact edge correspondence at rest. Each refined triangle inherits its
    parent's corner attributes in that parent's own UV chart.
    """

    def __init__(self, faces, side, zone, fraction):
        f = np.asarray(faces)
        if (
            f.ndim != 2
            or f.shape[1] != 3
            or f.dtype.kind not in "iu"
            or side.ndim != 1
            or zone.shape != side.shape
            or zone.dtype != bool
            or side.dtype != bool
            or not 0 < fraction < 0.5
            or np.any(f < 0)
            or np.any(f >= len(side))
        ):
            raise ValueError("Invalid faces, masks or rail spacing")
        self.n = len(side)
        select = side[f]
        blend = select.any(1) & ~select.all(1) & zone[f].any(1)
        self.preserved = np.flatnonzero(~blend)
        new = []
        basis = []
        parents = []
        edges = {}
        eye = np.eye(3)
        for i in np.flatnonzero(blend):
            tri = f[i]
            minority = select[i].sum() == 1
            j = int(np.argmax(select[i] == minority))
            a, b, c = np.roll(np.arange(3), -j)
            coord = {int(x): eye[t] for t, x in enumerate(tri)}

            def split(k, tri=tri, a=a, minority=minority, coord=coord):
                s, t = int(tri[a]), int(tri[k])
                if not (zone[s] or zone[t]):
                    return None
                pair = (s, t) if minority else (t, s)
                u = edges.setdefault(pair, len(side) + 2 * len(edges))
                ids = (u, u + 1) if minority else (u + 1, u)
                for node, alpha in zip(ids, (fraction, 1 - fraction)):
                    coord[node] = (1 - alpha) * eye[a] + alpha * eye[k]
                return ids

            ab, ac = split(b), split(c)
            x, y, z = map(int, tri[[a, b, c]])
            if ab and ac:
                p, q = ab
                l, m = ac
                triangles = [(x, p, l), (p, q, m), (p, m, l), (q, y, z), (q, z, m)]
            elif ab:
                p, q = ab
                triangles = [(x, p, z), (p, q, z), (q, y, z)]
            elif ac:
                l, m = ac
                triangles = [(x, y, l), (l, y, m), (m, y, z)]
            else:
                raise ValueError("Invalid partition")
            for row in triangles:
                new.append(row)
                parents.append(i)
                basis.append([coord[k] for k in row])
        if not edges:
            raise ValueError("Empty interface")
        self.edges = np.array(list(edges), dtype=np.intp)
        self.parents = np.asarray(parents)
        self.basis = np.asarray(basis)
        self.fraction = fraction
        self.faces = np.vstack((f[self.preserved], np.array(new, dtype=f.dtype)))

    def rails(self, v):
        """Return nodes ordered as alternating first-side and second-side samples."""
        if len(v) != self.n:
            raise ValueError("Vertex count mismatch")
        p, q = v[self.edges].swapaxes(0, 1)
        a = self.fraction
        return np.stack((p + a * (q - p), q + a * (p - q)), axis=1).reshape(
            (-1,) + p.shape[1:]
        )

    def corners(self, attr):
        if attr.ndim != 3 or attr.shape[:2] != (
            len(self.preserved) + len(np.unique(self.parents)),
            3,
        ):
            raise ValueError("Expected source triangle corner attributes")
        extra = np.einsum("nij,njk->nik", self.basis, attr[self.parents])
        return np.concatenate((attr[self.preserved], extra.astype(attr.dtype)))
