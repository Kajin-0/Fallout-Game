"""R3 review contact rules in metres. Keep the R2 mesh gate as raw evidence."""

import numpy as np
from skin76 import norm, smooth


def dot(a, b):
    return np.einsum("...i,...i->...", a, b)


def closest(q, a, b):
    e = b - a
    t = np.clip(dot(q - a, e) / np.maximum(dot(e, e), 1e-20), 0, 1)
    return a + t[..., None] * e


def distances(a, b, c, d):
    u = b - a
    v = d - c
    w = a - c
    uu = dot(u, u)
    uv = dot(u, v)
    vv = dot(v, v)
    uw = dot(u, w)
    vw = dot(v, w)
    det = uu * vv - uv * uv
    s = (uv * vw - vv * uw) / np.maximum(det, 1e-20)
    t = (uu * vw - uv * uw) / np.maximum(det, 1e-20)
    interior = (det > 1e-20) & (s >= 0) & (s <= 1) & (t >= 0) & (t <= 1)
    return np.minimum.reduce(
        [
            norm(q - closest(q, r, l))
            for q, r, l in [(a, c, d), (b, c, d), (c, a, b), (d, a, b)]
        ]
        + [np.where(interior, norm(w + s[:, None] * u - t[:, None] * v), np.inf)]
    )


class Cushions:
    """Continuous soft cuff pressure. Only the pectoral garment can yield."""

    def __init__(self, field):
        v = field.v
        x, y, z = v.T
        mask = (
            smooth((0.239 - abs(x)) / 0.057)
            * smooth((y + 0.014) / 0.054)
            * smooth((1.492 - z) / 0.073)
            * smooth((z - 1.16) / 0.11)
        )
        self.ids = np.flatnonzero(mask)
        self.weight = mask[self.ids, None]
        self.rig = field.rig

    def apply(self, v, p, a):
        for j in (20, 52):
            # End of the forearm capsule. Compression decays to zero
            # outside a 76 mm neighborhood. Never move wrist or finger rings.
            start = 0.16 * p[j - 3] + 0.84 * p[j]
            q = v[self.ids]
            delta = q - closest(q, start, p[j])
            d = norm(delta)[:, None]
            amount = 0.017 * smooth((0.076 - d) / 0.052)
            v[self.ids] += self.weight * amount * delta / np.maximum(d, 0.024)
        return v


class Capsules:
    """Conservative interior volumes and wider soft envelopes in the measured bind."""

    def __init__(self, rig):
        # Endpoint IDs, soft radius, interior radius in mm, anatomical group.
        self.rig = rig
        self.bones = [
            (1, 4, 154, 71, "abdomen"),
            (4, 7, 177, 82, "chest"),
            (8, 11, 68, 34, "neck"),
            (76, 77, 112, 64, "head"),
        ]

        for offset in [0, 32]:
            rows = [
                (14, 17, 77, 33, "arm"),
                (17, 20, 61, 25, "forearm"),
                (20, 21, 43, 20, "palm"),
                (37, 40, 86, 45, "thigh"),
                (40, 42, 66, 27, "leg"),
                (42, 43, 54, 22, "foot"),
            ]
            rows.extend((22 + k, 24 + k, 11, 4, "digit") for k in range(0, 15, 3))
            self.bones.extend(
                (lo + offset, hi + offset, r, r0, label)
                for lo, hi, r, r0, label in rows
            )
        # Test non-neighbor groups. Mesh coverage is independent of these pairs.
        self.pairs = []
        for i in range(len(self.bones)):
            for k in range(i + 1, len(self.bones)):
                sa = (i - 4) // 11
                sb = (k - 4) // 11
                a = self.bones[i][4]
                b = self.bones[k][4]
                if sa < 0 and sb < 0:
                    continue
                if sa == sb and (
                    (a, b)
                    in [
                        ("arm", "forearm"),
                        ("forearm", "palm"),
                        ("forearm", "digit"),
                        ("palm", "digit"),
                        ("digit", "digit"),
                        ("thigh", "leg"),
                        ("leg", "foot"),
                    ]
                ):
                    continue
                if a == "abdomen" and b == "thigh":
                    continue
                self.pairs.append((i, k))
        self.pick = np.array(self.pairs)
        self.idx = np.array([b[:2] for b in self.bones])
        radii = np.array([b[2:4] for b in self.bones]) * 0.001
        self.outer, self.core = radii[self.pick].sum(axis=1).T
        self.neutral = self.gaps(rig.points, rig.A)
        self.core = np.minimum(self.core, 0.94 * self.neutral)
        self.outer = np.minimum(self.outer, self.neutral)

    def gaps(self, p, a):
        axis = (a[11] @ self.rig.A[11].T)[:, 2]
        nodes = np.vstack([p, p[11] + axis * 0.053, p[11] + axis * 0.156])
        lines = nodes[self.idx]
        (a, b), (c, d) = lines[self.pick].transpose(1, 2, 0, 3)
        return distances(a, b, c, d)

    def inspect(self, p, a):
        distance = self.gaps(p, a)
        soft = np.maximum(0, self.outer - distance) * 1000
        gap = (distance - self.core) * 1000

        def pair(idx):
            return "/".join(
                self.bones[i][4] + str(self.bones[i][0]) for i in self.pairs[idx]
            )

        return dict(
            core=int((gap < 0).sum()),
            min_core_mm=round(float(gap.min()), 4),
            worst=pair(gap.argmin()),
            soft_pairs=int((soft > 1e-6).sum()),
            soft_max_mm=round(float(soft.max()), 4),
            cost=round(float(soft @ soft), 4),
        )


def plane_span(a, b):
    # Excursion of the shallower end of b beyond the plane of a.
    n = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])
    n = n / np.maximum(norm(n)[:, None], 1e-15)
    z = dot(b - a[:, 0:1], n[:, None])
    return np.maximum(0, np.minimum(z.max(1), -z.min(1)))


def classify(gate, rest, v, raw):
    bad = raw["bad"]
    if not len(bad):
        return np.zeros(0, bool), np.empty(0), np.empty(0)
    bind = rest[gate.f[bad]].mean(2)
    x, y, z = bind.transpose(2, 0, 1)
    # Both triangles must be on the garment in the same local crease.
    same = (gate.face[bad] == 0).all(1)
    pocket = (
        (abs(abs(x) - 0.202) < 0.026)
        & (abs(y + 0.031) < 0.092)
        & (abs(z - 1.28) < 0.078)
    ).all(1)
    belt = ((abs(x) < 0.175) & (y > 0.056) & (abs(z - 0.923) < 0.029)).all(1)
    knee = (
        (abs(abs(x) - 0.224) < 0.07) & (abs(y - 0.045) < 0.050) & (abs(z - 0.51) < 0.04)
    ).all(1)
    material = norm(bind[:, 0] - bind[:, 1]) * 1000
    aa, bb = v[gate.f[bad]].transpose(1, 0, 2, 3)
    extent = np.maximum(plane_span(aa, bb), plane_span(bb, aa)) * 1000
    local = same & (pocket | belt | knee) & (material <= 18) & (extent <= 3.5)
    return local, material, extent


class Policy:
    def __init__(self, rig, gate, rest):
        self.proxy = Capsules(rig)
        self.gate = gate
        self.rest = rest

    def assess(self, v, p, a):
        result = self.proxy.inspect(p, a)
        raw = self.gate.inspect(v)
        local, span, depth = classify(self.gate, self.rest, v, raw)
        count = int((~local).sum())
        result.update(
            fold_pairs=int(local.sum()),
            blocked_pairs=count,
            raw_pairs=len(local),
            span_mm=round(float(span.max(initial=0)), 4),
            straddle_mm=round(float(depth.max(initial=0)), 4),
            nested=len(raw["contained"]),
            inherited=raw["inherited"],
            seams=raw["join"],
            valid=not (count or raw["contained"] or result["core"]),
        )
        return result, raw, local


class Guarded:
    """Check the entire sampled path before returning playback frames."""

    def __init__(self, motion, skin, policy):
        self.motion = motion
        self.skin = skin
        self.policy = policy

    def generate(self, controls, observer=None):
        from contact import Blocked

        xyz, world, *_ = self.motion.evaluate(controls)
        if not len(xyz):
            raise ValueError("Empty path")
        cache = {}
        records = []
        for tick, (p, a) in enumerate(zip(xyz, world)):
            key = p.tobytes(), a.tobytes()
            if key not in cache:
                vertex = self.skin.deform(p, a)
                report, raw, local = self.policy.assess(vertex, p, a)
                if observer is not None:
                    observer(tick, p, a, vertex, report, raw, local)
                cache[key] = (tick, report)
            first, report = cache[key]
            records.append(dict(report, first=first))
        indices = [i for i, r in enumerate(records) if not r["valid"]]
        if indices:
            raise Blocked(indices, records)
        return xyz, world, records


def open_review(directory, library):
    from replay import load_fit
    from contact import Surface, Gate
    from pose_shapes import open_field
    from motion import Motion

    rig = load_fit(directory / "neutral.npz")
    skin = open_field(rig, directory)
    with np.load(directory / "surface.npz", allow_pickle=False) as f:
        v, t, s, r = [f[k] for k in ("rest", "triangles", "shells", "rings")]
    gate = Gate(Surface(library, v, t), v, s, r, rig.points[[20, 52]])
    return Guarded(Motion(rig), skin, Policy(rig, gate, v))


if __name__ == "__main__":
    import argparse
    from pathlib import Path
    from repair import solve

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("library", type=Path)
    parser.add_argument("study", type=int, choices=range(1, 15))
    parser.add_argument("--mirror", action="store_true")
    args = parser.parse_args()
    gen = open_review(args.directory, args.library.resolve())
    goal, rejected, (_, _, report) = solve(gen, args.study, mirror=args.mirror)
    print(
        "Rejected exact samples",
        len(rejected or []),
        "admitted controls",
        goal,
        "samples",
        len(report),
        "local fold samples",
        sum(bool(m["fold_pairs"]) for m in report),
    )
