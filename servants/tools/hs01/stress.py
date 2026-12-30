"""Seeded envelope probes and geometric FK invariants, independent of a renderer."""

import numpy as np
from kinematics import SIDES, apply, transpose as tr, vecrot as rot
from motion import Motion, InvalidPose
from exercises import exercises, sample


def norm(x):
    return np.linalg.norm(x, axis=-1)


def direction(x):
    return x / norm(x)[..., None]


def errors(rig, c, p, a, delta):
    parents = rig.parent[1:]
    relative = apply(tr(a[:, parents]), p[:, 1:] - p[:, parents])
    pivot = norm(relative - rig.offset[1:]).max(1)
    length = abs(norm(relative) - norm(rig.offset[1:])).max(1)
    for i, v in rig.endpoints(p, a).items():
        length = np.maximum(length, abs(norm(v - p[:, i]) - norm(rig.tips[i])))
    basis = abs(tr(a) @ a - np.eye(3)).max((1, 2, 3))
    parity = abs(np.linalg.det(a) - 1).max(1)
    local = abs(tr(rig.local[1:]) @ tr(a[:, parents]) @ a[:, 1:] - delta[:, 1:]).max((1, 2, 3))
    hinge = swing = plane = np.zeros(len(p))
    for side, s in SIDES:
        for prefix, base, i, j, k, channel, sign in [
            ("shoulder", "thoracic3", "upperArm", "forearm", "wrist", "elbow", 1),
            ("hip", "pelvis", "thigh", "shin", "ankle", "knee", -1),
        ]:

            def ix(name):
                return rig.index[name + "." + side]

            def get(name):
                return c[name + "." + side]

            x, y, z = [p[:, ix(name)] for name in (i, j, k)]
            u = direction(y - x)
            v = direction(z - y)
            cross = np.cross(u, v)
            angle = np.degrees(np.arctan2(norm(cross), (u * v).sum(-1)))
            hinge = np.maximum(hinge, abs(angle - get(channel)))
            expected = sign * a[:, ix(j), :, 0] * np.sin(np.radians(get(channel)))[:, None]
            plane = np.maximum(plane, norm(cross - expected))
            b = rig.index[base]
            actual = apply(rig.A[b] @ tr(a[:, b]), u)
            expected = -rot(get(prefix + "Flex"), -s * get(prefix + "Out"))[:, :, 2]
            swing = np.maximum(swing, norm(actual - expected))
    values = dict(
        length_m=length,
        parent_m=pivot,
        ortho=basis,
        determinant=parity,
        local_rotation=local,
        hinge_deg=hinge,
        hinge_plane=plane,
        swing_vector=swing,
    )
    for key, v in values.items():
        if not np.isfinite(v).all() or v.max() > 1e-9:
            raise AssertionError((key, v.max()))
    return values


def clearances(rig, p):
    """Sampled axis proxies only. No skin, collision solver or contact guarantee."""

    def xyz(k):
        return p[:, rig.index[k]]

    mid = np.stack(
        [
            xyz(k)
            for k in [
                "pelvis",
                "lumbar1",
                "lumbar2",
                "lumbar3",
                "thoracic1",
                "thoracic2",
                "thoracic3",
                "cervical1",
            ]
        ],
        1,
    )

    def dist(q):
        return norm(q[:, None] - mid).min(1)

    gap = {}
    for side, _ in SIDES:

        def at(name):
            return xyz(name + "." + side)

        for part, joints, r in [
            ("upper", ["upperArmTwist2", "forearm"], 0.205),
            ("lower", ["forearmTwist1", "forearmTwist2", "wrist"], 0.19),
            ("hand", ["palm", "middleMCP", "middleDIP"], 0.18),
        ]:
            gap[part + "." + side] = np.minimum.reduce([dist(at(j)) for j in joints]) - r
        gap["floor." + side] = np.minimum(at("toe")[:, 2], at("ankle")[:, 2])
    gap["knees"] = norm(xyz("shin.L") - xyz("shin.R")) - 0.13
    gap["palms"] = norm(xyz("palm.L") - xyz("palm.R")) - 0.09
    return gap


def proposals(mo, seed=160104, n=10000):
    rng = np.random.default_rng(seed)
    groups = [
        ["pelvis", "lumbar", "thoracic"],
        ["head", "neck"],
        ["shoulder", "armTurn", "shrug", "protract"],
        ["elbow", "pronate", "wrist", "radial"],
        ["cup", "oppose", "thumb"],
        ["hip", "knee", "shin"],
        ["dorsi", "invert", "toe"],
        ["index", "middle"],
    ]
    group = rng.integers(len(groups), size=n)
    ctrl = {}
    for k, (lo, hi, _) in mo.rules.items():
        if not np.isfinite(lo):
            lo, hi = -0.05, 0.05
        v = rng.uniform(lo, hi, n)
        scale = rng.uniform(0.14, 0.49, n)
        if k in ["yaw", "rootx", "rooty"]:
            scale[:] = 1
        for j, names in enumerate(groups):
            if k.startswith(tuple(names)):
                scale[group == j] = 1.0
        ctrl[k] = mo.rest[k] + (v - mo.rest[k]) * scale
    # Couple tendon excursions in the background. Challenge the selected group directly.
    for s, _ in SIDES:
        for f in ("index", "middle", "ring", "little"):
            k = f + "DIP." + s
            ctrl[k] = np.where(
                (group == 7) & (f in ("index", "middle")),
                ctrl[k],
                0.57 * ctrl[f + "PIP." + s] + rng.uniform(-4, 4, n),
            )
    return ctrl, groups, group


def stress(mo, seed=160104, n=10000):
    ctrl, groups, group = proposals(mo, seed, n)
    ok, reasons, _, _ = mo.inspect(ctrl)
    trials = []
    for i in range(n):
        trials.append(
            dict(
                case=i,
                challenge="/".join(groups[group[i]]),
                decision="accepted" if ok[i] else "rejected",
                reason=" | ".join(k for k, v in reasons.items() if v[i]),
            )
        )
    ids = np.flatnonzero(ok)
    worst = {}
    for start in range(0, len(ids), 256):
        sub = ids[start : start + 256]
        c = {k: v[sub] for k, v in ctrl.items()}
        p, a, delta, _ = mo.evaluate(c)
        vals = errors(mo.rig, c, p, a, delta)
        gaps = clearances(mo.rig, p)
        for k, v in vals.items():
            worst[k] = max(worst.get(k, 0.0), float(v.max()))
        for i, j in enumerate(sub):
            trials[j].update({k: f"{v[i]:.3e}" for k, v in vals.items()})
            trials[j]["flags"] = " | ".join(k for k, v in gaps.items() if v[i] < 0)
    if len(ids) == 0 or len(ids) == n:
        raise AssertionError("No contrast")
    fields = trials[ids[0]].keys()
    return [{k: r.get(k, "") for k in fields} for r in trials], worst


def check(mo):
    rig = mo.rig
    rows = []

    def test(label, c, valid):
        try:
            p, a, delta, d = mo.evaluate(c)
            errors(rig, mo.inspect(c)[2], p, a, delta)
            detail = "accepted"
        except InvalidPose as exc:
            detail = str(exc)
        if valid != (detail == "accepted"):
            raise AssertionError((label, detail))
        rows.append(dict(test=label, expected="accept" if valid else "reject", result=detail))

    test("registered standing", {}, True)
    p, a, delta, _ = mo.evaluate({})
    np.testing.assert_allclose(p[0], rig.points, atol=1e-12)
    np.testing.assert_allclose(a[0], rig.A, atol=1e-12)
    for k, (lo, hi, _) in mo.rules.items():
        if np.isfinite(lo):
            test(k + " low", {k: lo - 0.001}, False)
            test(k + " high", {k: hi + 0.001}, False)
    for c in [
        {"headTurn": np.nan},
        {"rootz": np.inf},
        {"forearmBend.R": 1},
        {"elbow.L": [25, 165]},
        {"yaw": []},
    ]:
        test(str(c), c, False)
    for label, _, goal, _, bad, why in exercises():
        for mirror in [False, True]:

            def reflect(values):
                return {
                    ((k[:-1] + ("R" if k.endswith("L") else "L")) if mirror and "." in k else k): v
                    for k, v in values.items()
                }

            name = label + (" opposite" if mirror else "")
            test(name, reflect(goal), True)
            test(name + " / " + why, reflect(goal | bad), False)
        curve = sample(mo.rest, goal, np.linspace(0, 1, 481))
        test(label + " full path", curve, True)
        p, a, _, _ = mo.evaluate(curve)
        if norm(np.diff(p, axis=0)).max() > 0.04 or abs(np.diff(a, axis=0)).max() > 0.09:
            raise AssertionError(label + " discontinuity")
        np.testing.assert_allclose(p, p[::-1], atol=1e-12)
        np.testing.assert_allclose(a, a[::-1], atol=1e-12)
    # Check mirrored swings and common root covariance independently.
    c = {
        k + "." + s: v
        for s, _ in SIDES
        for k, v in dict(
            shoulderFlex=39, shoulderOut=45, hipOut=26, elbow=45, knee=45, hipFlex=32
        ).items()
    }
    p, a, *_ = mo.evaluate(c)
    q, b, *_ = mo.evaluate(c | dict(yaw=74, rootx=1.1, rooty=-0.4, rootz=0.025))
    np.testing.assert_allclose(q, apply(rot(z=74), p) + [1.1, -0.4, 0.025], atol=1e-12)
    np.testing.assert_allclose(b, rot(z=74) @ a, atol=1e-12)
    for i, j in [("upperArm", "forearm"), ("thigh", "shin")]:

        def vec(side):
            return direction(p[0, rig.index[j + "." + side]] - p[0, rig.index[i + "." + side]])

        np.testing.assert_allclose(vec("L"), vec("R") * [-1, 1, 1], atol=1e-12)
        if min(vec("R")[:2]) <= 0:
            raise AssertionError(i + " swing")
    return rows
