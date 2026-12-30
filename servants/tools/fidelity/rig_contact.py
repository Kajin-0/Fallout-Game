"""Full evaluated surface. Labels organize the BVH and diagnostics, never cull faces."""

import ctypes as C
import os
from pathlib import Path
import weakref
import numpy as np
import hands


def ptr(a):
    return C.c_void_p(a.ctypes.data)


class Tree:
    def __init__(self, v, f, g):
        lib = self.lib = C.CDLL(str(Path(os.environ["O"]) / "rig_intersections.so"))
        lib.prepare.restype = C.c_void_p
        lib.prepare.argtypes = [C.c_int] + [C.c_void_p] * 3
        lib.evaluate.argtypes = [C.c_void_p] * 2
        lib.release_tree.restype = lib.extract.restype = None
        lib.release_tree.argtypes = [C.c_void_p]
        lib.extract.argtypes = [C.c_void_p] * 3
        v = np.ascontiguousarray(v, "d")
        f = np.ascontiguousarray(f, "i")
        g = np.ascontiguousarray(g, "i")
        self.shape = v.shape
        if (
            v.shape != (len(v), 3)
            or f.shape != (len(g), 3)
            or g.ndim != 1
            or f.min() < 0
            or f.max() >= len(v)
        ):
            raise ValueError("Invalid mesh")
        self.handle = lib.prepare(len(g), ptr(f), ptr(v), ptr(g))
        weakref.finalize(self, lib.release_tree, self.handle)

    def scan(self, v):
        v = np.ascontiguousarray(v, "d")
        if v.shape != self.shape or not np.isfinite(v).all():
            raise ValueError("Invalid coordinates")
        n = self.lib.evaluate(self.handle, ptr(v))
        pairs = np.empty((n, 3), "i")
        xyz = np.empty((n, 3), "d")
        self.lib.extract(self.handle, ptr(pairs), ptr(xyz))
        return pairs, xyz


digits = ["palm", "index", "middle", "ring", "little", "thumb"]


class Body:
    def __init__(self, q):
        self.n = len(q.faces)
        self.nv = len(q.source.v)
        w = np.zeros((self.nv, 20), "f")
        w[q.source.body] = q.w
        w[q.source.keep, 3] = 1.0
        self.labels = list(q.names) + [d + "." + s for s in ("R", "L") for d in digits]
        self.group = w[q.faces].sum(1).argmax(1)
        self.faces = q.faces
        self.tree = None

    def vertices(self, q, body=None):
        parts = [q.deform() if body is None else body]
        fs = [q.faces]
        gs = [self.group[: self.n]]
        for j, base in [(5, 20), (9, 26)]:
            v, f, c, g = hands.posed(q, j)
            fs.append(f + sum(map(len, parts)))
            gs.append(g[f[:, 0]] + base)
            parts.append(v)
        v = np.vstack(parts)
        faces = np.vstack(fs)
        groups = np.concatenate(gs)
        if (
            self.tree is None
            or not np.array_equal(self.faces, faces)
            or not np.array_equal(self.group, groups)
        ):
            self.group = groups
            self.faces = faces
            self.tree = Tree(v, faces, groups)
        return v


def inside(tree, v, component):
    """Call immediately after scan. Every region belongs to one closed
    component. Two votes flag an interior vertex, split votes are logged."""
    comp = np.ascontiguousarray(component, "i")
    v = np.ascontiguousarray(v, "d")
    if comp.shape != (len(v),) or comp.min() < 0 or v.shape != tree.shape:
        raise ValueError("Invalid components")
    votes = np.zeros((len(v), int(comp.max()) + 1), "B")
    fn = tree.lib.containment
    fn.restype = None
    fn.argtypes = [C.c_void_p, C.c_void_p, C.c_int, C.c_void_p, C.c_int, C.c_void_p]
    fn(tree.handle, ptr(v), len(v), ptr(comp), votes.shape[1], ptr(votes))
    return votes


def components(b):
    c = np.zeros(b.tree.shape[0], "i")
    c[b.faces[b.n :]] = b.group[b.n :, None] - 19
    if np.ptp(c[b.faces], axis=1).any():
        raise ValueError("Inconsistent hand components")
    return c


def classify(b, h):
    a, d = np.sort(b.group[h[:, :2]], axis=1).T
    # Report wrist/cuff and palm/digit attachments explicitly. Do not
    # discard remote intersections of those same surfaces at fingertips.
    body = d < 20
    masks = dict(
        body=body,
        within=body & (a == d),
        across=body & (a != d),
        upperL_chest=(a == 1) & (d == 9),
        upperR_chest=(a == 1) & (d == 5),
        torso_arm=(a <= 3) & (d >= 4) & (d <= 11),
        arm_hinge=((a == 5) & (d == 6)) | ((a == 9) & (d == 10)),
        head=(a == 3) | (d == 3),
        lower=((a >= 12) & (a < 20)) | ((d >= 12) & (d < 20)),
        cuff=((a == 6) & (d == 20)) | ((a == 10) & (d == 26)),
        fingers=((a > 20) & (a != 26) & (d != a) & (d != 26)),
        hand_body=(a < 20) & (d >= 20),
        palm_digit=((a == 20) & (d > 20) & (d < 26)) | ((a == 26) & (d > 26)),
        hand_hand=(a >= 20) & (a < 26) & (d >= 26),
    )
    return masks
