"""Review-only binding in the calibrated standing space. No input arrays are modified."""

import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.spatial.transform import Rotation


def norm(v):
    return np.linalg.norm(v, axis=-1)


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def edges(faces):
    return np.unique(
        np.sort(np.vstack((faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [0, 2]])), axis=1), axis=0
    )


def bind(rig, v, faces, body, head, legacy, collar, mix, shells):
    # The old body masks supply anatomical ownership, including garment boundaries.
    # Interpolate each segment along its own longitudinal coordinate, not world Z.
    w = np.zeros((len(v), len(rig.nodes)))
    old = legacy.astype(float).copy()
    old /= old.sum(1)[:, None]
    p = rig.points

    def channel(ids, mas, knots, dist):
        for k, i in enumerate(knots):
            left = 1 if k == 0 else smooth((dist - k + 1))
            right = 1 if k == len(knots) - 1 else 1 - smooth(dist - k)
            w[ids, i] += mas * left * right

    def axis(ids, a, b):
        u = p[b] - p[a]
        return (v[ids] - p[a]) @ u / (u @ u)

    def split(j, knots, bins, pos):
        ids = np.flatnonzero(old[:, j] > 0)
        x = pos(body[ids])
        channel(body[ids], old[ids, j], knots, np.interp(x, bins, np.arange(len(bins))))

    z = lambda i: v[i, 2]
    split(0, [1, 2], [0.985, 1.087], z)
    split(1, [1, 2, 3, 4, 5, 6, 7], [0.960, 1.045, 1.121, 1.197, 1.277, 1.362, 1.438], z)
    split(2, [7, 8, 9, 10, 11], [1.432, 1.465, 1.493, 1.528, 1.564], z)
    w[body, 11] += old[:, 3]
    for base, j, h, g in ((12, 4, 12, 1), (44, 8, 16, 7)):
        a = base + 2
        split(j, [7, base, base + 1, a], [0.01, 0.36, 0.8, 1.25], lambda i: axis(i, base, a))
        for src, k, count in [
            (j + 1, a, 3),
            (j + 2, a + 3, 3),
            (h, base + 25, 3),
            (h + 1, base + 28, 2),
        ]:
            split(
                src,
                list(range(k, k + count)),
                np.linspace(0.12, 0.83, count),
                lambda i: axis(i, k, k + count),
            )
        w[body, a + 6] += old[:, j + 3]
        w[body, base + 30 : base + 32] += old[:, h + 2 : h + 4]
        # All cuff vertices remain driven by forearm and wrist. Prevent creasing at the join.
        ids = body[old[:, j + 2] > 0.45]
        frac = 0.40 * smooth((axis(ids, a + 3, a + 6) - 0.77) / 0.23)
        w[ids] *= 1 - frac[:, None]
        w[ids, a + 6] += frac
        # Palm and digit shells have longitudinal rings. Root rings share
        # motion with the adjacent shell; distal phalanges have independent weights.
        palm = a + 7
        ids = np.flatnonzero(shells == g)
        channel(ids, 1, [a + 5, a + 6, palm], np.repeat([0.60, 0.88, 1.16, 1.65, 2, 2], 16))
        for digit in range(5):
            ids = np.flatnonzero(shells == g + 1 + digit)
            m = palm + 1 + 3 * digit
            if digit == 4:
                stations = np.repeat([0.02, 0.55, 1.33, 1.97, 2.32, 2.9, 3], 10)
            else:
                stations = np.repeat([0, 0.58, 1.04, 1.45, 2.0, 2.46, 2.99, 3], 9)
            channel(ids, 1, [palm, m, m + 1, m + 2], stations)
    w[head, 11] = 1
    # Diffusion stays on the surface graph and never crosses a gap in space.
    # Pin the protected face; blend the head into the collar on the body side only.
    e = edges(faces)
    e = e[shells[e[:, 0]] == 0]
    i, j = np.vstack([e, e[:, ::-1]]).T
    l = norm(v[i] - v[j])
    m = csr_matrix((1 / np.maximum(l, 0.002), (i, j)), shape=(len(v), len(v)))
    m = diags(1 / np.maximum(np.asarray(m.sum(1)).ravel(), 1)) @ m
    ids = body[collar]
    for _ in range(8):
        w[body] = 0.44 * w[body] + 0.56 * (m @ w)[body]
    w[ids] *= 1 - mix
    w[ids, 11] += mix.ravel()
    w[w < 1e-7] = 0
    if w.min() < 0 or not np.isfinite(w).all() or np.any(w.sum(1) < 0.999):
        raise ValueError("unbound skin")
    w /= w.sum(1)[:, None]
    return w


def mul(a, b):
    x = a[:, :3]
    y = b[:, :3]
    return np.c_[a[:, 3:] * y + b[:, 3:] * x + np.cross(x, y), a[:, 3] * b[:, 3] - (x * y).sum(1)]


class Skin:
    def __init__(self, rig, rest, weights):
        self.rig = rig
        self.v = rest
        if (
            weights.shape != (len(rest), 76)
            or not np.allclose(weights.sum(1), 1, atol=1e-10, rtol=0)
            or np.any(weights < 0)
        ):
            raise ValueError("invalid skin")
        self.w = csr_matrix(weights)

    def deform(self, xyz, world, method="dual"):
        r = world @ self.rig.A.transpose(0, 2, 1)
        t = xyz - np.einsum("ijk,ik->ij", r, self.rig.points)
        if method == "linear":
            return (
                np.einsum("ijk,ik->ij", (self.w @ r.reshape(-1, 9)).reshape(-1, 3, 3), self.v)
                + self.w @ t
            )
        if method != "dual":
            raise ValueError(method)
        a = Rotation.from_matrix(r).as_quat()
        # Unwrap parent to child. No independent positive-scalar canonicalization
        # at 180 degrees. All overlapping influences lie on local chains.
        for i, j in enumerate(self.rig.parent):
            if j >= 0 and a[i] @ a[j] < 0:
                a[i] *= -1
        d = 0.5 * mul(np.c_[t, np.zeros(len(t))], a)
        blend = self.w @ np.c_[a, d]
        l = norm(blend[:, :4])
        if l.min() < 1e-5:
            raise ValueError("ambiguous dual quaternion")
        blend /= l[:, None]
        x = blend[:, :3]
        s = blend[:, 3:4]
        y = blend[:, 4:7]
        u = blend[:, 7:]
        # The dual part parallel to the real part cancels in the vector component.
        return self.v + 2 * (np.cross(x, np.cross(x, self.v) + s * self.v + y) + s * y - u * x)


def fair_surface(v, faces, weights, body, head, shells, spacing=0.012, radius=0.063):
    """Smooth across thin pieces of garment that overlap at bind. Interpolate
    a density-normalized field at the actual vertices, without remeshing.
    Use only the continuous actor shell when building this field."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    from scipy.spatial import cKDTree

    w = weights.copy()
    e = faces[shells[faces[:, 0]] == 0]
    u, b, c = v[e].transpose(1, 0, 2)
    area = norm(np.cross(b - u, c - u))
    mass = np.bincount(e.ravel(), weights=np.repeat(area, 3), minlength=len(v))
    p = v[body]
    grid = (p - p.min(0)) / spacing + 1.0
    dims = (np.ceil(grid.max(0)) + 3).astype(int)
    lower = grid.astype("i")
    ids = np.array(list(np.ndindex(2, 2, 2)))[:, None, :] + lower[None, :, :]
    factors = np.prod(1 - np.abs(grid[None, :, :] - ids), axis=-1) * mass[body]
    flat = np.ravel_multi_index(tuple(ids.transpose(2, 0, 1)), dims).ravel()

    def filtered(source):
        volume = np.bincount(flat, weights=(source * factors).ravel(), minlength=np.prod(dims)).reshape(
            dims
        )
        return map_coordinates(gaussian_filter(volume, radius / spacing, truncate=3.5), grid.T, order=1)

    d = filtered(1.0)
    for j in np.where(w[body].max(0) > 0)[0]:
        w[body, j] = filtered(weights[body, j]) / d
    # Adjacent in space is not adjacent on the skin. Below the axilla
    # permit no diffusion between the dangling arms and the thighs/trunk.
    reach = 1 - smooth((p[:, 2] - 0.97) / 0.21)
    for start in (12, 44):
        active = weights[body, start : start + 9].sum(1)
        mask = active > 0.5
        w[body[~mask], start : start + 9] *= 1 - reach[~mask, None]
        w[body[mask], :start] *= 1 - reach[mask, None]
        w[body[mask], start + 9 :] *= 1 - reach[mask, None]
    w[body] /= w[body].sum(1)[:, None]
    # Retain the original rigid head partition, using distance on the rest
    # mesh to extend a continuous attachment into the upper collar.
    dist = cKDTree(v[head]).query(p)[0]
    mix = 1 - smooth((dist - 0.008) / 0.135)
    w[body] *= 1 - mix[:, None]
    w[body, 11] += mix
    # At each overlapping wrist shell the cuff and first palm ring share
    # the same blend. Fade toward the original distal forearm and palm.
    for g, k in [(1, 20), (7, 52)]:
        ids = np.flatnonzero(shells == g)
        wrist = v[ids[:16]].mean(0)
        blend = np.zeros(w.shape[1])
        blend[k - 1 : k + 1] = [0.63, 0.37]
        d = norm(p - wrist)
        m = (1 - smooth((d - 0.056) / 0.078)) * (weights[body, k - 4 : k + 1].sum(1) > 0.5)
        w[body] *= 1 - m[:, None]
        w[body] += m[:, None] * blend
        w[ids[:16]] = blend
        w[ids[16:32]] = 0.55 * blend + 0.45 * w[ids[16:32]]
    w[w < 1e-6] = 0
    w /= w.sum(1)[:, None]
    return w


class ElevationSkin(Skin):
    """Counter the bulging of a broad quaternion blend as the arm rises.
    Interpolate toward a more local linear field over each elevated sleeve.
    Measure swing against the moving thorax. Neither the camera nor a
    specific animation participates in the correction.
    """

    def __init__(self, rig, rest, weights, local, shells):
        super().__init__(rig, rest, weights)
        self.local = Skin(rig, rest, 0.62 * weights + 0.38 * local)
        self.masks = []
        for side in (1, -1):
            x, y, z = rest.T
            self.masks.append(
                smooth((side * x - 0.045) / 0.115)
                * smooth((z - 0.9) / 0.14)
                * (1 - smooth((z - 1.46) / 0.11))
                * (shells == 0)
            )

    def amplitude(self, xyz, world):
        down = (world[..., 7, :, :] @ self.rig.A[7].T) @ np.array([0.0, 0.0, -1.0])
        gain = []
        for j in (14, 46):
            arm = xyz[..., j + 3, :] - xyz[..., j, :]
            angle = np.degrees(np.arccos(np.clip((arm * down).sum(-1) / norm(arm), -1, 1)))
            gain.append(0.92 * smooth((angle - 65.0) / 65.0))
        return np.stack(gain, axis=-1)

    def deform(self, xyz, world, method="mixed"):
        if method != "mixed":
            return super().deform(xyz, world, method)
        v = super().deform(xyz, world)
        gain = self.amplitude(xyz, world)
        if not gain.any():
            return v
        mix = gain[0] * self.masks[0] + gain[1] * self.masks[1]
        return v + mix[:, None] * (self.local.deform(xyz, world, "linear") - v)
