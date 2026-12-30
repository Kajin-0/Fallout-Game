"""Conservative animation envelopes in degrees. These are rig controls,
not an individual clinical assessment. Only root travel uses metres.
The public evaluator rejects whole invalid rows before computing FK.
"""

import numpy as np
from kinematics import FINGERS, SIDES, vecrot as rot, transpose as tr, apply

TRUNK = {
    "pelvis": ((-18, 22), (-16, 16), (-32, 32)),
    "lumbar": ((-16, 32), (-19, 19), (-12, 12)),
    "thoracic": ((-17, 30), (-24, 24), (-36, 36)),
    "neck": ((-30, 36), (-27, 27), (-48, 48)),
    "head": ((-22, 20), (-15, 15), (-34, 34)),
}
LIMB = {
    "shoulderFlex": (-44, 165, "Absolute forward swing component from down"),
    "shoulderOut": (-32, 165, "Absolute outward swing component from down"),
    "armTurn": (-62, 84, "External positive, narrows with elevation"),
    "shrug": (-5, 9, "Extra clavicle lift, scapula follows"),
    "protract": (-10, 14, "Extra forward clavicle rotation"),
    "elbow": (0, 144, "Absolute hinge bend in calibrated plane"),
    "pronate": (-82, 76, "Positive palm down with elbow forward"),
    "wristFlex": (-61, 69, "Positive toward palm"),
    "radial": (-32, 19, "Positive toward thumb"),
    "cup": (0, 13, "Palm curl"),
    "oppose": (-8, 43, "Thumb opposition"),
    "thumbMCP": (-6, 45, "Thumb base curl"),
    "thumbIP": (-9, 60, "Thumb end curl"),
    "hipFlex": (-17, 126, "Absolute forward swing component from down"),
    "hipOut": (-19, 45, "Absolute outward swing component from down"),
    "hipTurn": (-32, 44, "External positive"),
    "knee": (0, 137, "Absolute hinge bend in calibrated plane"),
    "shinTurn": (-16, 18, "External positive, unlocked by flexion"),
    "dorsi": (-46, 15, "Toe toward shin positive"),
    "invert": (-15, 24, "Sole toward midline positive"),
    "toe": (-23, 49, "Extension positive"),
}


def policy():
    table = {"yaw": (-180, 180, "World heading")}
    for k in "xyz":
        table["root" + k] = (-np.inf, np.inf, "Root translation in metres")
    for group, limits in TRUNK.items():
        for suffix, bounds in zip(("Flex", "Side", "Turn"), limits):
            table[group + suffix] = (
                *bounds,
                "Group total from standing, positive forward / right / left turn",
            )
    for side, s in SIDES:
        for k, spec in LIMB.items():
            table[k + "." + side] = spec
        for f in FINGERS:
            for joint, a, b in [
                ("MCP", -13, 70),
                ("PIP", -12, 76),
                ("DIP", -7, 51),
                ("Spread", -12, 12),
            ]:
                table[f + joint + "." + side] = (
                    a,
                    b,
                    "Change from curled rest. Spread positive toward thumb",
                )
    return table


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def angle(x):
    return np.degrees(np.arccos(np.clip(x, -1, 1)))


class InvalidPose(ValueError):
    pass


class Motion:
    def __init__(self, rig):
        self.rig = rig
        self.rules = policy()
        self.rest = {k: rig.neutral.get(k, 0.0) for k in self.rules}
        self.base = self._drivers({k: np.array([v]) for k, v in self.rest.items()})

    def _drivers(self, c):
        values = {}
        for side, s in SIDES:

            def get(k):
                return c[k + "." + side]

            f, b = get("shoulderFlex"), get("shoulderOut")
            e = np.hypot(f, b)
            # Delayed smooth recruitment, more upward rotation for lateral reach.
            t = smooth((e - 17) / 149)
            lateral = np.maximum(b, 0) / np.maximum(e, 1)
            forward = np.maximum(f, 0) / np.maximum(e, 1)
            values[side] = dict(
                elevation=e,
                clavLift=12 * t + get("shrug"),
                clavBack=12 * t * lateral - 7 * t * forward - get("protract"),
                clavSpin=19 * t,
                scapUp=(33 + 8 * lateral) * t + 0.33 * get("shrug"),
                scapTilt=17 * t,
                scapForward=t * (9 * forward - 3 * lateral) + 0.58 * get("protract"),
            )
        return values

    def inspect(self, controls):
        unknown = set(controls) - self.rules.keys()
        if unknown:
            raise InvalidPose("Unknown control " + str(sorted(unknown)))
        try:
            arrays = np.broadcast_arrays(
                *[np.atleast_1d(np.asarray(controls.get(k, v), float)) for k, v in self.rest.items()]
            )
        except (TypeError, ValueError) as exc:
            raise InvalidPose("Inconsistent controls") from exc
        if arrays[0].ndim != 1 or not len(arrays[0]) or not np.isfinite(arrays).all():
            raise InvalidPose("Expected nonempty finite scalar or vector channels")
        c = dict(zip(self.rest, arrays))
        reasons = {}

        def reject(tag, mask):
            if np.any(mask):
                reasons[tag] = mask

        for k, (lo, hi, _) in self.rules.items():
            reject("range " + k, (c[k] < lo) | (c[k] > hi))

        def oval(keys, limit=1):
            return (
                sum((c[k] / np.where(c[k] < 0, -self.rules[k][0], self.rules[k][1])) ** 2 for k in keys)
                > limit + 1e-10
            )

        for k in TRUNK:
            reject(k + " combined", oval([k + x for x in ("Flex", "Side", "Turn")], 1.13))
        reject(
            "neck and head",
            (abs(c["neckTurn"] + c["headTurn"]) > 72)
            | (abs(c["neckSide"] + c["headSide"]) > 36)
            | (abs(c["neckFlex"] + c["headFlex"]) > 46),
        )
        reject(
            "whole spine",
            (abs(c["lumbarTurn"] + c["thoracicTurn"] + c["pelvisTurn"]) > 64)
            | (abs(c["lumbarFlex"] + c["thoracicFlex"] + c["pelvisFlex"]) > 68),
        )
        d = self._drivers(c)
        for side, s in SIDES:

            def k(x):
                return x + "." + side

            def get(x):
                return c[k(x)]

            def fail(rule, mask):
                reject(k(rule), mask)

            h = d[side]
            e = h["elevation"]
            f = get("shoulderFlex")
            b = get("shoulderOut")
            fail(
                "shoulder cone",
                (e > 165) | (b < -7 - 25 * smooth(f / 65)) | (f < -44 + 36 * smooth((b - 37) / 70)),
            )
            t = smooth((e - 72) / 90)
            fail(
                "shoulder rotation",
                (get("armTurn") < -62 + 75 * t + 0.52 * np.maximum(-f, 0))
                | (get("armTurn") > 84 - 24 * t - 14 * smooth(-b / 30)),
            )
            fail(
                "girdle",
                (h["clavLift"] > 18)
                | (h["clavLift"] < -5)
                | (abs(h["clavBack"]) > 21)
                | (get("shrug") < -5 + 4 * t)
                | (abs(get("protract")) > 14 - 6 * t),
            )
            elbow = get("elbow")
            pron = get("pronate")
            fail(
                "elbow and roll",
                abs(pron) > 82 - 13 * smooth((elbow - 108) / 36) - 7 * smooth((18 - elbow) / 18),
            )
            wf = get("wristFlex")
            r = get("radial")
            x = wf / np.where(wf > 0, 69, 61)
            y = r / np.where(r > 0, 19, 32)
            fail("wrist ellipse", x * x + y * y + 0.36 * x * y > 1 - 0.18 * (pron / 82) ** 2 + 1e-10)
            flex = []
            for digit in FINGERS:
                m, p, i, u = [get(digit + z) for z in ("MCP", "PIP", "DIP", "Spread")]
                fail(
                    digit + " tendon",
                    (i > 0.76 * np.maximum(p, 0) + 10)
                    | (i < 0.40 * p - 11)
                    | (abs(u) > 12 - 9 * smooth(m / 70))
                    | (m + p + i > 177 - 0.55 * np.maximum(wf, 0)),
                )
                flex.append(m)
            fail("finger neighbors", np.max(abs(np.diff(flex, axis=0)), axis=0) > 56)
            fail(
                "thumb",
                (get("thumbIP") > 34 + 0.81 * get("thumbMCP"))
                | (get("thumbMCP") > 30 + 0.52 * get("oppose"))
                | (get("oppose") + get("cup") > 50),
            )
            hip = get("hipFlex")
            knee = get("knee")
            fail(
                "hip cone",
                oval([k("hipFlex"), k("hipOut")], 1.10)
                | (abs(get("hipTurn")) > 44 - 21 * smooth((hip - 65) / 61) - 0.27 * abs(get("hipOut"))),
            )
            fail(
                "hip and knee",
                (hip > 86 + 40 * smooth(knee / 78)) | (hip < -17 + 10 * smooth((knee - 70) / 67)),
            )
            fail("knee screw", abs(get("shinTurn")) > 2 + 16 * smooth(knee / 54))
            fail("ankle", oval([k("dorsi"), k("invert")]) | (get("dorsi") > 11 + 4 * smooth(knee / 35)))
            fail(
                "toe and ankle",
                get("toe") > 49 - 0.49 * np.maximum(0, get("dorsi")) - 0.68 * abs(get("invert")),
            )
        ok = np.ones(len(arrays[0]), bool)
        for mask in reasons.values():
            ok &= ~mask
        return ok, reasons, c, d

    def evaluate(self, controls):
        ok, reasons, c, d = self.inspect(controls)
        if not ok.all():
            j = np.flatnonzero(~ok)[0]
            raise InvalidPose((int(j), [key for key, m in reasons.items() if m[j]]))
        rig = self.rig
        delta = np.tile(np.eye(3), (len(ok), len(rig.nodes), 1, 1))

        def put(key, m):
            delta[:, rig.index[key]] = m

        put("root", rot(y=c["yaw"]))
        for group, weights in [
            ("pelvis", [1]),
            ("lumbar", [0.28, 0.39, 0.33]),
            ("thoracic", [0.29, 0.34, 0.37]),
            ("neck", [0.34, 0.36, 0.30]),
            ("head", [1]),
        ]:
            for j, w in enumerate(weights):
                name = (
                    ("cervical" if group == "neck" else group) + str(j + 1)
                    if len(weights) > 1
                    else group
                )
                put(name, rot(c[group + "Flex"] * w, c[group + "Turn"] * w, c[group + "Side"] * w))
        for side, s in SIDES:

            def k(x):
                return x + "." + side

            def g(x):
                return c[k(x)]

            def drive(x):
                return d[side][x] - self.base[side][x]

            def local(name, R):
                a = rig.A[rig.index[k(name)]]
                return a.T @ R @ a

            C = rot(y=-s * drive("clavLift"), z=-s * drive("clavBack"))
            a = rig.A[rig.index[k("clavicle")]]
            C = C @ a @ rot(y=s * drive("clavSpin")) @ a.T
            put(k("clavicle"), local("clavicle", C))
            S = rot(drive("scapTilt"), -s * drive("scapUp"), s * drive("scapForward"))
            put(k("scapula"), local("scapula", S))
            # Swing is defined in the thorax/pelvis frame. Remove the
            # girdle contribution before applying the local humeral swing.
            for prefix, bone, twist in [
                ("shoulder", "upperArm", "armTurn"),
                ("hip", "thigh", "hipTurn"),
            ]:
                f = prefix + "Flex"
                b = prefix + "Out"
                U = rot(g(f), -s * g(b)) @ rot(self.rest[k(f)], -s * self.rest[k(b)]).T
                if bone == "upperArm":
                    U = tr(C @ S) @ U
                axial = s * g(twist)
                put(k(bone), local(bone, U) @ rot(y=0.50 * axial))
                put(k(bone + "Twist1"), rot(y=0.30 * axial))
                put(k(bone + "Twist2"), rot(y=0.20 * axial))
            # The hinges themselves have a single DOF. Roll occurs distal to them.
            put(k("forearm"), rot(g("elbow") - self.rest[k("elbow")]))
            put(k("forearmTwist1"), rot(y=-s * 0.40 * g("pronate")))
            put(k("forearmTwist2"), rot(y=-s * 0.60 * g("pronate")))
            put(k("wrist"), rot(x=g("radial"), z=s * g("wristFlex")))
            put(k("palm"), rot(z=s * g("cup")))
            for digit in FINGERS:
                put(k(digit + "MCP"), rot(x=g(digit + "Spread"), z=s * g(digit + "MCP")))
                for j in ["PIP", "DIP"]:
                    put(k(digit + j), rot(z=s * g(digit + j)))
            put(k("thumbCMC"), rot(-0.55 * g("oppose"), s * 0.40 * g("oppose"), s * 0.72 * g("oppose")))
            for j in ("thumbMCP", "thumbIP"):
                put(k(j), rot(x=-g(j)))
            put(k("shin"), rot(self.rest[k("knee")] - g("knee")))
            put(k("shinTwist1"), rot(y=s * g("shinTurn")))
            put(k("ankle"), rot(g("dorsi"), s * g("invert")))
            put(k("toe"), rot(g("toe")))
        p, a = rig._forward(delta, np.stack([c["root" + j] for j in "xyz"], axis=1))
        return p, a, delta, d
