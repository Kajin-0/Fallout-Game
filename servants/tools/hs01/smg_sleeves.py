"""Bilateral HS01 sleeve retie. The operator takes no camera, action or frame."""

from dataclasses import dataclass

import numpy as np
from scipy.sparse import coo_matrix, csr_matrix, diags
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

from skin76 import edges, norm, smooth


def split(s, stations):
    u = np.interp(s, stations, np.arange(len(stations)))
    return smooth(1 - np.abs(u[:, None] - np.arange(len(stations))))


def rotations(a, g):
    r = Rotation.from_matrix(a @ g.A.transpose(0, 2, 1)).as_quat()
    for i, j in enumerate(g.parent):
        if j >= 0 and r[j] @ r[i] < 0:
            r[i] *= -1
    return r


def arm_field(v, p, side, skin, suit, body, source_ids=()):
    # Follow anatomical stations on the actual sleeve. The bind's pivot can
    # sit near the rear surface, particularly under a raised forearm plate.
    k = 14 if side > 0 else 46
    shoulder, elbow, wrist = p[[k, k + 3, k + 6]]
    x, y, z = v.T
    x = x * side
    mask = body & (x > 0.203) & (x < 0.435) & (abs(y + 0.08) < 0.155)
    line = []
    for zz in np.arange(1.0, 1.32, 0.025):
        sel = mask & (abs(z - zz) < 0.019) & (x > 0.224)
        a, b = np.percentile(v[sel, :2], [4, 96], axis=0)
        line.append((a + b) / 2)
    axis = np.asarray(line)
    # Elbow station from the arm-only section, before it meets the trunk.
    center = np.r_[axis[8], elbow[2]]
    center[0] = 0.6 * center[0] + 0.4 * elbow[0]
    t = (shoulder[2] - z) / (shoulder[2] - elbow[2])
    f = (elbow[2] - z) / (elbow[2] - wrist[2])
    mids = (
        shoulder
        + np.minimum(1, t[:, None]) * (center - shoulder)
        + np.maximum(0, f[:, None]) * (wrist - center)
    )
    radius = norm((v - mids)[:, :2])
    lateral = smooth((x - 0.168) / 0.076)
    field = (
        lateral
        * smooth((z - 0.955) / 0.079)
        * smooth((1.581 - z) / 0.079)
        * smooth((0.186 - radius) / 0.069)
        * body
    )
    arm = smooth((x - 0.172) / 0.077) * smooth((0.161 - radius) / 0.067)
    field *= np.maximum(smooth((x - 0.185) / 0.065), skin[:, k - 2 : k + 7].sum(1).A1)
    plate = np.zeros(len(v))
    if suit != "Jacket":
        # Wide hard guards stay on one common shoulder frame. The cloth
        # underneath follows the humerus through a separate twist field.
        plate = smooth((z - (1.383 if suit == "Combat" else 1.362)) / 0.054) * smooth(
            (x - 0.179) / 0.066
        )
        field = np.maximum(
            field,
            plate
            * body
            * smooth((1.59 - z) / 0.056)
            * smooth((0.225 - abs(y + 0.05)) / 0.055),
        )
    if len(source_ids):
        use = source_ids[x[source_ids] > 0]
        field[use] = np.maximum(0.01, field[use])
    ix = np.flatnonzero(field > 0.006)
    t, f = t[ix], f[ix]
    w = skin[ix].toarray()
    claim = arm[ix, None]
    bend = smooth((t - 0.67) / 0.62)
    up = split(t, [0.14, 0.53, 0.85]) * (1 - bend[:, None])
    lower = split(f, [-0.08, 0.43, 0.88]) * bend[:, None]
    cuff = smooth((f - 0.74) / 0.27)
    if suit in ("Combat", "Metal"):
        # A forearm guard takes a single intermediate roll. The hand stays
        # on its original track, connected through a short yielding cuff.
        rigid = smooth((f - 0.02) / 0.19) * smooth((0.94 - f) / 0.22)
        lower = (
            lower * (1 - rigid[:, None]) + np.array([0, 1, 0]) * (rigid * bend)[:, None]
        )
    target = np.zeros_like(w)
    target[:, k : k + 3] = up
    target[:, k + 3 : k + 6] = lower * (1 - cuff[:, None])
    target[:, k + 6] = cuff * bend
    cap = plate[ix]
    twist = smooth((t + 0.05) / 0.47) * (1 - cap)
    if suit == "Jacket":
        twist = 0.15 + 0.85 * twist
    target *= twist[:, None]
    target[:, k - 1] = 0.66 * (1 - twist)
    target[:, k] += 0.34 * (1 - twist)
    # Blend the spatial registration only at the seam. Preserve torso ownership.
    claim = np.maximum(claim, cap[:, None])
    w += (target - w) * claim
    w /= w.sum(1)[:, None]
    field = field[ix]
    return ix, field, csr_matrix(w), (center - elbow) * 0.80, k, cap, t, f, claim[:, 0]


@dataclass
class Result:
    v: np.ndarray
    audit: tuple
    attempts: int
    fixed: int


class Sleeves:
    def __init__(self, q):
        self.q = q
        self.g = g = q.g
        v = q.v
        body = np.zeros(len(v), bool)
        body[q.body] = True
        body[q.head] = False
        body[q.shells != 0] = False
        self.fields = [
            arm_field(
                v, g.points, side, q.skin.w, q.name, body, getattr(q, "arm_ids", ())
            )
            for side in (1, -1)
        ]
        ix = self.index = np.concatenate([s[0] for s in self.fields])
        field = np.concatenate([s[1] for s in self.fields])
        assert len(ix) == len(np.unique(ix)) and body[ix].all()
        lookup = self.lookup = np.full(len(v), -1, int)
        lookup[ix] = np.arange(len(ix))
        e = edges(q.f[(lookup[q.f] >= 0).any(1)])
        i, j = e.T
        self.i, self.j = i, j
        self.rest = v[j] - v[i]
        self.size = ds = norm(self.rest)
        m = len(e)
        B = (
            coo_matrix(
                (np.tile([-1.0, 1.0], m), (np.repeat(np.arange(m), 2), e.ravel())),
                shape=(m, len(v)),
            )
            .tocsc()[:, ix]
            .tocsr()
        )
        k = (0.007 / np.maximum(0.003, ds)) ** 1.6
        cap = np.zeros(len(v))
        for ids, _, _, _, _, rigid, *_ in self.fields:
            cap[ids] = rigid
        k *= 1 + 3 * cap[i] * cap[j]
        self.grad = B.T @ diags(k)
        self.reg = 0.029 * (1 + cap[ix])
        self.field = field
        self.mat = (self.grad @ B + diags(self.reg + 0.0015 * (field**-2 - 1))).tocsc()
        self.solve = splu(self.mat).solve
        self.sides = []
        self.factor = 1.0 / self.mat.diagonal()
        for ii, fi, _, _, _, _, _, _, _ in self.fields:
            group = np.zeros(len(v), bool)
            group[ii[fi > 0.25]] = True
            self.sides.append(np.flatnonzero((ds > 0.002) & group[i] & group[j]))
        self.stations = cap
        self.ext, self.local = np.unique(e, return_inverse=True)
        self.local = self.local.reshape(-1, 2)
        self.weights = q.skin.w[self.ext].toarray()
        self.active = np.flatnonzero(lookup[self.ext] >= 0)
        for ids, _, w, *_ in self.fields:
            self.weights[np.searchsorted(self.ext, ids)] = w.toarray()
        self.weights = csr_matrix(self.weights)
        self.rows = np.searchsorted(self.ext, ix)

    def delta(self, v, p, a):
        rot = rotations(a, self.g)
        qr = self.weights @ rot
        l, r = self.local.T
        direction = Rotation.from_quat(qr[l] + qr[r]).apply(self.rest)
        desired = []
        rest = self.q.v
        for ix, _, w, offset, k, cap, t, f, claim in self.fields:
            # Rotate sections about their own center. Cancel eccentricity at
            # flexion while retaining the exact undeformed rest surface.
            ids = self.rows[self.lookup[ix]]
            Q = Rotation.from_quat(qr[ids])
            a0, b0, c0 = self.g.points[[k, k + 3, k + 6]]
            a1, b1, c1 = p[[k, k + 3, k + 6]]
            h = np.clip(t, 0, 1)
            g = np.clip(f, 0, 1)
            mix = h - g
            bind = a0 + (b0 - a0) * h[:, None] + (c0 - b0) * g[:, None]
            posed = a1 + (b1 - a1) * h[:, None] + (c1 - b1) * g[:, None]
            angle = Rotation.from_quat(rot[k : k + 6]).magnitude()
            change = smooth((angle.max() - 0.13) / 0.97)
            goal = (
                Q.apply(rest[ix] - bind - offset * mix[:, None])
                + posed
                + offset * (mix * (1 - change))[:, None]
            )
            desired.append((goal - v[ix]) * claim[:, None])
        goal = np.vstack(desired)
        err = direction - (v[self.j] - v[self.i])
        delta = self.solve(self.grad @ err + self.reg[:, None] * goal)
        # Limit the intervention in quiet poses. Interpolate on a smooth
        # material strain scale without changing a pose or its time.
        strain = np.abs(
            np.log(
                np.maximum(
                    1.0e-8, norm(v[self.i] - v[self.j]) / np.maximum(self.size, 1.0e-8)
                )
            )
        )
        for side, (ix, *_) in zip(self.sides, self.fields):
            amount = smooth((np.mean(strain[side]) - 0.018) / 0.074)
            delta[self.lookup[ix]] *= amount * (
                0.76 if self.q.name == "Jacket" else 1.0
            )
        # Prevent the raised arm from pulling the whole breastplate.
        # Saturate gradually before a long lever can displace the rim.
        excess = np.maximum(0, norm(delta) - 0.060)
        delta *= (
            (0.060 + 0.040 * np.tanh(excess / 0.040)) / np.maximum(0.060, norm(delta))
        )[:, None]
        if hasattr(self.q, "arm_ids"):
            # P08 already supplies the distal cuff and contact taper.
            # Do not twist this part a second time.
            delta *= smooth((rest[self.index, 2] - 0.97) / 0.084)[:, None]
        return delta

    def quality(self, v):
        s = norm(v[self.j] - v[self.i]) / np.maximum(self.size, 1e-8)
        return np.array(
            [np.mean(abs(np.log(np.maximum(s[ids], 1e-8)))) for ids in self.sides]
        )

    def fit(self, v, p, a, prop, audit, material=None):
        q = self.q
        origin, raw, fold = audit
        key = q.policy.gate.key
        allpairs = key(raw["bad"])
        blocked = key(raw["bad"][~fold])
        # The target is absolute. A replacement neutral never receives the
        # previous study delta. The comparison surface supplies constraints.
        source = v if material is None else material
        dx = self.delta(source, p, a) + (source[self.index] - v[self.index])
        value = dx.copy()
        # Resolve contact on the evaluated surface. Hold only vertices
        # that cross and extend that boundary harmonically into the sleeve.
        old_score = self.quality(v)
        allowance = smooth((abs(q.v[self.index, 0]) - 0.215) / 0.052) * smooth(
            self.field
        )
        if q.name == "Combat":
            # This one cast changes the entire eccentric sleeve. A second
            # length projection here can drive its elbow flange back through
            # the biceps. Let the screened retie carry the whole plate.
            allowance[:] = 0
        zero = np.zeros(len(dx), bool)
        penalized = np.zeros(2, int)
        for it in range(10):
            u = v.copy()
            if it == 0 and allowance.any():
                # Redistribute stretch on free material outside the axillary
                # attachment. Preserve contact boundaries at every retry.
                for _ in range(2):
                    u[self.index] = v[self.index] + value
                    line = u[self.j] - u[self.i]
                    tension = np.clip(
                        1.0 - self.size / np.maximum(norm(line), 1.0e-9), -0.30, 0.78
                    )
                    value -= (
                        0.47
                        * (self.factor * allowance)[:, None]
                        * (self.grad @ (line * tension[:, None]))
                    )
            u[self.index] = v[self.index] + value
            score = self.quality(u)
            for j, (ids, *_) in enumerate(self.fields):
                if score[j] > old_score[j] * 1.04 + 0.0001:
                    k = self.lookup[ids]
                    value[k] *= 0.50
                    penalized[j] += 1
                    if penalized[j] >= 3:
                        value[k] = 0
                    u[ids] = v[ids] + value[k]
            stats, data, local = trial = q.policy.assess(u, p, a)
            bad = data["bad"]
            new = ~np.isin(key(bad), allpairs) | (~local & ~np.isin(key(bad), blocked))
            touch = q.pairs(u, prop)
            deeper = stats["straddle_mm"] > origin["straddle_mm"] + 0.0001
            if (
                not new.any()
                and not len(touch)
                and not deeper
                and stats["nested"] <= origin["nested"]
            ):
                if (self.quality(u) <= old_score * 1.04 + 0.0001).all():
                    return Result(u, trial, it, int(zero.sum()))
                continue
            hit = np.unique(np.r_[bad[new].ravel(), touch[:, 0]])
            if deeper:
                from selective import plane_span

                a0, a1 = u[q.f[bad]].transpose(1, 0, 2, 3)
                depth = np.maximum(plane_span(a0, a1), plane_span(a1, a0)) * 1000
                hit = np.union1d(hit, bad[depth > origin["straddle_mm"]])
            if not len(hit):
                break
            points = self.q.v[np.unique(q.f[hit])]
            # Freeze intersections and feather the constraint across the
            # surrounding material. Do not transmit pressure to the other arm.
            gap = cKDTree(points).query(q.v[self.index], distance_upper_bound=0.25)[0]
            if q.name == "Combat":
                weight = smooth((gap - 0.011 - 0.009 * it) / 0.073)
            else:
                weight = smooth((gap - 0.016 - 0.011 * it) / 0.068)
            zero |= weight == 0
            value *= weight[:, None]
            if it >= 6:
                for ids, *_ in self.fields:
                    k = self.lookup[ids]
                    if zero[k].any() and (gap[k] < 0.01).any():
                        value[k] = 0
        return Result(v, audit, 10, int(zero.sum()))
