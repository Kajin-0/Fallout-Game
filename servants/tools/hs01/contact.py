"""Final surface checks for the review rig. Coordinates are in metres."""

import ctypes as ct
import numpy as np


class Surface:
    def __init__(self, library, rest, faces):
        self.lib = lib = ct.CDLL(str(library))
        p, i = ct.c_void_p, ct.c_int
        lib.index_mesh.argtypes = [i, p, p]
        lib.index_mesh.restype = p
        lib.retire_mesh.argtypes = [p]
        lib.retire_mesh.restype = None
        lib.contacts.argtypes = [p, p, p, i]
        lib.contacts.restype = i
        self.f = np.ascontiguousarray(faces, "i")
        self.shape = rest.shape
        self.buffer = np.empty((8192, 2), "i")
        v = self._check(rest)
        if self.f.ndim != 2 or self.f.shape[1] != 3 or self.f.min() < 0 or self.f.max() >= len(v):
            raise ValueError("face indices")
        self.index = lib.index_mesh(len(self.f), self.f.ctypes.data, v.ctypes.data)

    def _check(self, v):
        v = np.ascontiguousarray(v, "d")
        if v.shape != self.shape or v.ndim != 2 or v.shape[1] != 3 or not np.isfinite(v).all():
            raise ValueError("vertex stream")
        return v

    def pairs(self, v):
        v = self._check(v)
        while True:
            n = self.lib.contacts(self.index, v.ctypes.data, self.buffer.ctypes.data, len(self.buffer))
            if n <= len(self.buffer):
                return self.buffer[:n].copy()
            self.buffer = np.empty((n, 2), "i")

    def __del__(self):
        if getattr(self, "index", None):
            self.lib.retire_mesh(self.index)


class Gate:
    """Enforce on final vertices. The BVH is the spatial broad phase.
    Shell boxes additionally bound enclosure tests on disconnected pieces.
    No triangle is discarded according to its weight or anatomical label.
    """

    def __init__(self, surface, rest, shells, rings, wrists=None):
        self.surface = surface
        self.f = f = surface.f
        self.shells = g = np.asarray(shells)
        self.rings = rings
        self.face = g[f[:, 0]]
        if (g[f] != self.face[:, None]).any():
            raise ValueError("torn shell")
        self.parts = [np.flatnonzero(g == j) for j in range(g.max() + 1)]
        self.tris = [np.flatnonzero(self.face == j) for j in range(len(self.parts))]
        if any((np.diff(ids) != 1).any() for ids in self.tris):
            raise ValueError("group triangles by shell")
        if any(len(x) == 0 for x in self.tris):
            raise ValueError("empty shell")
        self.inside = surface.lib.inside_shell
        self.inside.argtypes = [ct.c_void_p, ct.c_int, ct.c_int, ct.c_void_p]
        self.inside.restype = ct.c_int
        rest = surface._check(rest)
        self.reference = surface.pairs(rest)
        self.fixed = np.sort(self.key(self.reference))
        self.anchors = []
        if wrists is not None:
            for point in wrists:
                self.anchors.append((np.linalg.norm(rest - point, axis=1)[f].max(1) < 0.082))
        self.first = rings[f].min(1)
        self.last = rings[f].max(1)
        # Reject accidental calibration with nested shells.
        if self._enclosed(rest):
            raise ValueError("contained at rest")

    def key(self, pairs):
        return pairs[:, 0].astype("int64") * len(self.f) + pairs[:, 1]

    def _enclosed(self, v):
        # Entire disjoint closed components can be inside one another without
        # a single crossing. A contained component's AABB must fit as well.
        v = self.surface._check(v)
        boxes = [v[ids] for ids in self.parts]
        lo = np.array([x.min(0) for x in boxes])
        hi = np.array([x.max(0) for x in boxes])
        nested = np.all((lo[:, None] >= lo[None, :]) & (hi[:, None] <= hi[None, :]), axis=-1)
        np.fill_diagonal(nested, False)
        found = []
        for i, j in zip(*np.where(nested)):
            f = self.tris[j]
            ids = self.parts[i]
            probes = v[ids[np.linspace(0, len(ids) - 1, 5).astype(int)]]
            if all(
                self.inside(self.surface.index, int(f[0]), int(f[-1]), point.ctypes.data)
                for point in probes
            ):
                found.append((int(i), int(j)))
        return found

    def inspect(self, v):
        v = self.surface._check(v)
        pairs = self.surface.pairs(v)
        inherited = np.isin(self.key(pairs), self.fixed, assume_unique=True, kind="sort")
        fresh = pairs[~inherited]
        allowed = np.zeros(len(fresh), bool)
        if len(fresh):
            x, y = fresh.T
            a, b = self.face[x], self.face[y]
            for k, zone in enumerate(self.anchors):
                palm = 1 + 6 * k
                # A sleeve terminates inside the proximal half of a separate palm.
                allowed |= (a == 0) & zone[x] & (b == palm) & (self.last[y] <= 3)
                # Finger roots have literal overlap in the original assembled asset.
                allowed |= (
                    (a == palm)
                    & (b > palm)
                    & (b < palm + 5)
                    & (self.first[x] >= 4)
                    & (self.last[y] <= 2)
                )
                allowed |= (a == palm) & (b == palm + 5) & (self.first[x] >= 1) & (self.last[y] <= 4)
                allowed |= (a == palm + 1) & (b == palm + 2) & (self.last[x] <= 1) & (self.last[y] <= 1)
        nested = self._enclosed(v)
        bad = fresh[~allowed]
        return dict(
            valid=not (len(bad) or nested),
            total=len(pairs),
            inherited=int(inherited.sum()),
            join=int(allowed.sum()),
            crossings=len(bad),
            contained=nested,
            bad=bad,
        )

    def frame(self, skin, p, a):
        v = skin.deform(p, a)
        audit = self.inspect(v)
        if not audit["valid"]:
            raise ValueError(("rejected surface", audit["crossings"], audit["contained"]))
        return v, audit


class Blocked(ValueError):
    """One or more samples in a proposed trajectory were inadmissible."""

    def __init__(self, indices, results):
        self.indices = indices
        self.results = results
        super().__init__(f"Surface rejection at {len(indices)} samples, first {indices[0]}")


class Generator:
    """Atomic validation. No frames leave the generator until the entire
    sampled move passes. Controls must include any subframes to be tested.
    Cache is local to one immutable binding and compares exact world transforms.
    Use one worker per Surface. The native index is mutable during a traversal.
    """

    def __init__(self, motion, skin, gate):
        self.motion = motion
        self.skin = skin
        self.gate = gate
        self.cache = {}

    def generate(self, controls):
        p, a, *_ = self.motion.evaluate(controls)
        if not len(p):
            raise ValueError("Empty move")
        results = []
        for x, r in zip(p, a):
            key = (x.tobytes(), r.tobytes())
            if key not in self.cache:
                result = self.gate.inspect(self.skin.deform(x, r))
                result.pop("bad")
                self.cache[key] = result
            results.append(dict(self.cache[key]))
        bad = [i for i, m in enumerate(results) if not m["valid"]]
        if bad:
            raise Blocked(bad, results)
        return p, a, results
