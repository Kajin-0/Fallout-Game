"""Conservative native retie and material-frame corrective transport for HS01."""

import numpy as np
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree

from pose_shapes import Library
from skin76 import Skin, smooth


def bind_native(g, v, body, head, legacy, collar=None, mix=None, hand_weights=None):
    # Native ownership masks carry sleeve seams and protect the complete face.
    source = legacy.shape[1]
    assert source in (13, 20, 27)
    p = g.points
    if hasattr(legacy, "toarray"):
        legacy = legacy.toarray()
    old = legacy / legacy.sum(1, keepdims=True)
    I, J, W = [], [], []

    def add(ids, bone, w):
        i = w > 1.0e-7
        if i.any():
            I.append(ids[i])
            J.append(np.broadcast_to(bone, ids.shape)[i])
            W.append(w[i])

    def channel(k, nodes, stations=None, coord=None):
        j = np.where(old[:, k] > 1.0e-7)[0]
        ids = body[j]
        mass = old[j, k]
        if len(nodes) == 1:
            add(ids, nodes[0], mass)
            return
        u = np.interp(coord(ids), stations, np.arange(len(nodes)))
        left = u.astype(int)
        frac = smooth(u - left)
        add(ids, np.array(nodes)[left], mass * (1 - frac))
        add(ids, np.array(nodes)[np.minimum(left + 1, len(nodes) - 1)], mass * frac)

    def axis(i, j):
        vec = p[j] - p[i]
        return lambda ids: (v[ids] - p[i]) @ vec / (vec @ vec)

    z = lambda ids: v[ids, 2]
    channel(0, [1, 2], [p[1, 2] + 0.04, p[3, 2]], z)
    channel(1, list(range(1, 8)), p[1:8, 2], z)
    channel(2, [7, 8, 9, 10, 11], p[7:12, 2], z)
    if source == 20:
        channel(3, [11])
    for side, b in enumerate([0, 32]):
        leg = {20: [12, 16], 13: [8, 3], 27: [11, 3]}[source][side]
        upper = {20: [5, 9], 13: [11, 6], 27: [15, 7]}[source][side]
        if source != 13:
            channel(
                upper - 1,
                [7, b + 12, b + 13, b + 14],
                [0, 0.36, 0.8, 1.25],
                axis(b + 12, b + 14),
            )
        channel(upper, [b + 14, b + 15, b + 16], [0.1, 0.5, 0.86], axis(b + 14, b + 17))
        channel(leg, [b + 37, b + 38, b + 39], [0.1, 0.5, 0.86], axis(b + 37, b + 40))
        channel(leg + 1, [b + 40, b + 41], [0.1, 0.86], axis(b + 40, b + 42))
        if source == 20:
            channel(leg + 2, [b + 42])
            channel(leg + 3, [b + 43])
            channel(upper + 2, [b + 20])
        else:
            channel(leg + 2, [b + 42, b + 43], [0.74, 1.45], axis(b + 42, b + 43))
        inds = np.where(old[:, upper + 1] > 1.0e-7)[0]
        ids = body[inds]
        reach = axis(b + 17, b + 20)(ids)
        # Integrally modelled hands retain blended digit roots, never acquire extra shells.
        if source == 13:
            mass = old[inds, upper + 1] * smooth((reach - 1.07) / 0.29)
            old[inds, upper + 1] -= mass
            coords = (v[ids] - p[b + 20]) @ g.A[b + 20]
            fraction = smooth((coords[:, 1] - 0.065) / 0.085)
            digit = np.exp(
                -(
                    (
                        (coords[:, 2, None] - np.array([0.032, 0.011, -0.011, -0.032]))
                        / 0.022
                    )
                    ** 2
                )
            )
            digit /= np.maximum(1.0e-40, digit.sum(1, keepdims=True))
            thumb = smooth((coords[:, 2] - 0.021) / 0.024) * smooth(
                (0.081 - coords[:, 1]) / 0.05
            )
            add(ids, b + 21, mass * (1 - 0.48 * fraction) * (1 - 0.5 * thumb))
            add(ids, b + 34, mass * 0.5 * thumb)
            for i in range(4):
                add(
                    ids,
                    b + 22 + i * 3,
                    mass * (1 - 0.5 * thumb) * 0.48 * fraction * digit[:, i],
                )
        channel(
            upper + 1,
            [b + 17, b + 18, b + 19, b + 20],
            [0.12, 0.48, 0.82, 1.13],
            axis(b + 17, b + 20),
        )
        if source == 27:
            channel(
                [24, 23][side],
                [b + 13, b + 14, b + 15],
                [0.62, 1, 1.32],
                axis(b + 12, b + 14),
            )
            channel(upper + 2, [b + 20, b + 21], [0.2, 1.75], axis(b + 20, b + 21))
            for k in [upper + 3, [22, 20][side]]:
                idx = np.where(old[:, k] > 1.0e-7)[0]
                ids = body[idx]
                radial = ((v[ids] - p[b + 20]) @ g.A[b + 20])[:, 2]
                val = np.exp(
                    -(((radial[:, None] - [0.032, 0.011, -0.011, -0.032]) / 0.022) ** 2)
                )
                val /= np.maximum(1.0e-50, val.sum(1, keepdims=True))
                for i in range(4):
                    add(
                        ids,
                        b + 22 + 3 * i + int(k != upper + 3),
                        old[idx, k] * val[:, i],
                    )
            channel([21, 19][side], [b + 34])
            channel([26, 25][side], [b + 35])
    add(head, 11, np.ones(len(head)))
    if hand_weights is not None:
        for i in range(76):
            add(np.arange(len(v) - len(hand_weights), len(v)), i, hand_weights[:, i])
    w = coo_matrix(
        (np.concatenate(W), (np.concatenate(I), np.concatenate(J))), shape=(len(v), 76)
    ).tocsr()
    if collar is not None:
        idx = body[collar]
        w.data *= np.repeat(
            1 - np.bincount(idx, mix.ravel(), minlength=len(v)), np.diff(w.indptr)
        )
        w += coo_matrix(
            (mix.ravel(), (idx, np.full(len(idx), 11))), shape=w.shape
        ).tocsr()
    mass = w.sum(1).A1
    if not np.isfinite(mass).all() or mass.min() < 0.998 or w.data.min() < 0:
        raise ValueError(("unbound", mass.min(), mass.max()))
    w.data /= np.repeat(mass, np.diff(w.indptr))
    return w


def transport(g, v, body, src, src_body, src_g, library, strength):
    # Correspondences are used for displacement samples only. Vertices, triangles
    # and texture ownership stay native. Attenuate distant/out-of-garment points.
    index = cKDTree(src[src_body])
    sample = v[body].copy()
    if not np.array_equal(g.points, src_g.points):
        nodes = [1, 4, 7, 11, 14, 17, 20, 37, 40, 42, 46, 49, 52, 69, 72, 74]
        dist, ii = cKDTree(g.points[nodes]).query(sample, k=4)
        blend = 1 / (0.025 + dist) ** 3
        sample += np.einsum(
            "ij,ijk->ik",
            blend / blend.sum(1)[:, None],
            (src_g.points - g.points)[nodes][ii],
        )
    dist, near = index.query(sample)
    near = src_body[near]
    keys = []
    for joint, ch, knots, ids, d in library.keys:
        lookup = np.full(len(src), -1)
        lookup[ids] = np.arange(len(ids))
        dest = lookup[near]
        mask = (dest >= 0) & (dist < 0.075)
        gain = strength * smooth((0.075 - dist[mask]) / 0.058)
        keys.append(
            (joint, ch, knots, body[mask], d[:, dest[mask]] * gain[None, :, None])
        )
    return Library(g, keys)


class Native(Skin):
    def __init__(self, g, v, w, library):
        self.rig, self.v, self.w, self.library = g, v, w, library

    def deform(self, p, a):
        return self.library.apply(super().deform(p, a), a)


def diffuse(v, body, head, w, shapes, step=0.023, separate=False):
    """Smooth influences and corrective displacements in the same rest-space field.
    Faces and separate glove shells are pinned. No averaging of geometry.
    """
    from itertools import product

    from scipy.sparse import csr_matrix, diags

    vmin = v.min(0)
    size = np.ceil((v.max(0) - vmin) / step).astype(int) + 2
    pos = (v[body] - vmin) / step
    if separate:
        # A lowered hand can touch a skirt or thigh in the rest mesh.
        # Neighbouring skin in another anatomical region must never be a donor.
        arm = w[body, :][:, list(range(14, 37)) + list(range(46, 69))].sum(1).A1
        split = (arm > 0.5) & (v[body, 2] < 1.29)
        pos[split, 0] += size[0]
        size[0] *= 2
    base = pos.astype("i")
    frac = pos - base
    indexes = []
    weights = []
    for shift in product([0, 1], repeat=3):
        indexes.append(np.ravel_multi_index((base + shift).T, size))
        weights.append(np.prod(np.where(shift, frac, 1 - frac), axis=1))
    sample = csr_matrix(
        (
            np.array(weights, "f").T.ravel(),
            np.array(indexes, "i").T.ravel(),
            np.arange(len(body) + 1, dtype="i") * 8,
        ),
        shape=(len(body), int(size.prod())),
    )
    down = diags(1 / np.maximum(sample.sum(0).A1, 1.0e-6)) @ sample.T
    replace = (sample @ (down @ w[body])).tocsr()
    replace.data[replace.data < 0.00008] = 0
    replace.eliminate_zeros()
    replace.data /= np.repeat(replace.sum(1).A1, np.diff(replace.indptr))
    ids = np.setdiff1d(np.arange(len(v)), body)
    from scipy.sparse import vstack

    w = vstack([replace, w[ids]], format="csr")[np.argsort(np.r_[body, ids])]
    lookup = np.full(len(v), -1)
    lookup[body] = np.arange(len(body))
    remap = []
    for joint, ch, knots, idx, d in shapes.keys:
        data = d.transpose(1, 0, 2).reshape(len(idx), len(d) * 3)
        active = down[:, lookup[idx]]
        small = np.unique(active.nonzero()[0])
        filtered = sample[:, small] @ (active[small] @ data)
        use = np.where((abs(filtered) > 0.000001).any(1))[0]
        remap.append(
            (
                joint,
                ch,
                knots,
                body[use],
                filtered[use].reshape(len(use), len(d), 3).transpose(1, 0, 2),
            )
        )
    return w, Library(shapes.rig, remap)
