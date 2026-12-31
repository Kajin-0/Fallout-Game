"""Author the private material-space keys on the locked 76 transform rig.

Brush coordinates and offsets are millimetres. X points outwards on either
side. Y is anterior, Z superior. The hinge brush frames follow the bend.
"""

import numpy as np
from pose_shapes import drivers, Library
from skin76 import smooth, norm
from motion import Motion


def normalize(x):
    return x / np.linalg.norm(x)


class Sculpt:
    def __init__(self, base):
        self.field = base
        self.rig = base.rig
        self.motion = Motion(self.rig)
        self.v = base.v
        self.keys = []
        self.protected = np.ones(len(self.v), bool)
        self.protected[: base.n] = base.face

    def pose(self, j, goal):
        p, a, *_ = self.motion.evaluate(
            {k: np.array([float(value)]) for k, value in goal.items()}
        )
        p = p[0]
        a = a[0]
        self.center = p[j]
        self.frame, front, side = drivers(self.rig, a, j)
        self.posed = self.field.deform(p, a)
        self.delta = np.zeros_like(self.v)
        self.blend = np.ones(len(self.v))
        self.sign = 1 if j < 44 else -1
        self.axes = self.frame @ np.diag([self.sign, 1, 1])
        self.rest = (self.v - self.rig.points[j]) * [self.sign, 1, 1] * 1000
        if j in (17, 49, 40, 72):
            # +Y faces the closing side. +Z points toward the upper shaft.
            z = -a[j - 3, :, 1]
            y = normalize(a[j, :, 1] - z * (z @ a[j, :, 1]))
            x = normalize(np.cross(y, z))
            if x[0] * self.sign < 0:
                x = -x
            self.axes = np.column_stack([x, y, z])
        self.at = (self.posed - self.center) @ self.axes * 1000
        return front, side

    def dab(self, center, radii, move, mask=1):
        q = (self.at - center) / radii
        # Smooth ellipsoidal sculpt brush, zero slope at its edge.
        weight = np.maximum(0, 1 - (q * q).sum(axis=1)) ** 2
        self.delta += (weight * mask * self.blend)[:, None] * np.array(move)

    def capture(self):
        d = self.delta @ self.axes.T @ self.frame * 0.001
        d[self.protected] = 0
        return d

    def strip(self, j, channel, start, settings, brush):
        _, f0, s0 = drivers(self.rig, self.rig.A, j)
        neutral = {"forward": f0, "reverse": -f0, "side": s0}[channel]
        knots = [max(start, neutral + 1.0)]
        keys = []
        for value, goal in settings:
            front, side = self.pose(j, goal)
            theta = {"forward": front, "reverse": -front, "side": side}[channel]
            if theta <= knots[-1]:
                raise ValueError("Shape keys out of order")
            knots.append(theta)
            brush(value)
            keys.append(self.capture())
        values = np.array(keys)
        ids = np.flatnonzero(norm(values).max(0) > 1e-8)
        self.keys.append((j, channel, knots, ids, values[:, ids]))

    def shoulder(self, s):
        x, y, z = self.rest.T
        self.blend = (
            smooth((x + 123) / 70) * smooth((z + 320) / 100) * smooth((110 - z) / 75)
        )
        # Lift the underside of the sleeve away from the lats, roll the
        # cap towards the acromion, leave a smaller return crease below it.
        self.dab((33, 65, -60), (143, 199, 149), (1, -6, 31 * s))
        self.dab((59, 142, 8), (126, 119, 136), (-4, -3, 17 * s))
        self.dab((18, -17, -42), (131, 120, 134), (1, 8, 11 * s))
        self.dab((4, 41, -118), (97, 90, 68), (-4, 6, 8 * s))
        self.dab((19, 78, -84), (114, 72, 45), (1, -3, -5 * s))
        self.dab((61, -15, -5), (90, 78, 77), (-13, 8, 7 * s))
        self.dab((86, 28, -27), (110, 140, 157), (-22, 13, -10 * s))
        self.dab((34, 87, 20), (135, 165, 96), (0, 3, 20 * s))
        self.dab((37, 149, 75), (95, 102, 95), (7, 0, 10 * s))
        self.dab((74, 30, -53), (121, 156, 146), (-17, 9, -7 * s))
        self.dab((40, 92, -50), (103, 99, 101), (3, 3, -6 * s))
        self.delta[:, 0:2] *= s

    def lateral(self, s):
        x, y, z = self.rest.T
        self.blend = smooth((x + 112) / 69) * smooth((z + 314) / 110)
        self.dab((89, 0, -22), (149, 151, 130), (-24 * s, 0, 24 * s))
        self.dab((59, 0, 77), (105, 167, 129), (-8 * s, -9 * s, 8 * s))
        self.dab((23, 8, -76), (71, 99, 55), (-8 * s, -1, 9 * s))

    def elbow(self, s):
        # Material selections follow the seam from biceps to cuff.
        x, y, z = self.rest.T
        self.blend = (
            smooth((x + 103) / 61) * smooth((z + 256) / 90) * smooth((182 - z) / 78)
        )
        distal = smooth((42 - z) / 120)
        # Re-establish the straight extensor line and low point of the
        # olecranon. Flatten the inflated inside and re-form the fold.
        self.dab((10, 116, 18), (136, 167, 145), (3, -9, 21), distal)
        self.dab((0, 21, -29), (109, 103, 93), (1, -6, -3))
        self.dab((6, 85, -20), (126, 70, 73), (0, 0, 5))
        self.dab((0, 60, 56), (96, 74, 42), (0, 3, -5))
        self.dab((0, 38, 78), (108, 61, 28), (0, -3, 3))
        self.dab((-34, 139, 115), (105, 122, 96), (17, 6, 0), distal)
        self.dab((42, 9, -12), (53, 93, 87), (-4, 1, 0))
        self.dab((-34, 152, 236), (106, 123, 125), (23, 6, -5), distal)
        self.dab((-27, 46, 80), (73, 90, 77), (2, 9, -4), distal)
        self.dab((27, 46, -36), (83, 101, 79), (5, 2, -7))
        self.delta *= s
        self.dab(
            (12, -8, 3), (108, 116, 105), (0, -17, -8), max(0, 1 - abs(s - 0.22) * 2)
        )

    def hip(self, s):
        x, y, z = self.rest.T
        self.blend = (
            smooth((x + 162) / 90) * smooth((52 - z) / 86) * smooth((z + 399) / 123)
        )
        # Restore the trouser side seam and break at the front of the
        # hip. Shape the seat separately so the belt stays on the pelvis.
        self.dab((9, 166, -39), (192, 231, 205), (-6, 14, 43))
        self.dab((15, 217, -80), (162, 126, 119), (-2, 5, 10))
        self.dab((15, -11, -120), (172, 156, 104), (1, 4, 16))
        self.dab((72, 58, -77), (114, 130, 127), (3, -2, 10))
        self.dab((-56, 87, -58), (85, 109, 97), (7, 1, 8))
        self.dab((43, 119, 25), (137, 48, 58), (0, -7, -5))
        self.delta *= s

    def knee(self, s):
        x, y, z = self.rest.T
        self.blend = (
            smooth((x + 137) / 76) * smooth((z + 295) / 113) * smooth((234 - z) / 95)
        )
        # Ease the calf away from the popliteal fold. Retain a distinct
        # patella and a short trouser crease instead of broad radial gain.
        self.dab((5, 76, 97), (175, 161, 167), (0, 6, 3), smooth((-z + 8) / 121))
        self.dab((5, 20, -30), (132, 157, 99), (0, -6, -7))
        self.dab((1, -48, 12), (75, 53, 88), (0, -8, 0))
        self.dab((5, 55, 8), (106, 69, 39), (0, 2, 5))
        self.dab((43, 3, -8), (59, 146, 112), (1, 1, -1))
        self.dab((0, 58, 135), (138, 120, 110), (0, 10, -2), smooth((-z + 12) / 80))
        self.dab((4, 30, 121), (122, 88, 120), (0, -7, 3), smooth((z + 10) / 80))
        self.delta *= s

    def collar(self, s):
        # Return the front bib to the thorax below the moving neck.
        x, y, z = self.v.T
        self.blend = (
            smooth((1.544 - z) / 0.049)
            * smooth((z - 1.38) / 0.06)
            * smooth((0.164 - abs(x)) / 0.074)
        )
        self.dab((-16 * s, 88, -44), (142, 112, 85), (16 * s, 2, -2))
        self.dab((-63 * s, 4, -62), (86, 131, 80), (3 * s, 1, -6))

    def build(self):
        for offset, side in [(0, "R"), (32, "L")]:

            def pose(**kw):
                return {name + "." + side: value for name, value in kw.items()}

            self.strip(
                14 + offset,
                "forward",
                10,
                [
                    (gain, pose(shoulderFlex=f, shoulderOut=o, armTurn=r, elbow=e))
                    for f, o, r, e, gain in [
                        (52, 21, 18, 51, 0.30),
                        (91, 27, 34, 36, 0.70),
                        (120, 34, 44, 37, 1.0),
                    ]
                ],
                self.shoulder,
            )
            self.strip(
                14 + offset,
                "side",
                42,
                [
                    (gain, pose(shoulderFlex=0, shoulderOut=o, armTurn=r, elbow=18))
                    for o, r, gain in [(90, 22, 0.58), (161, 28, 1.0)]
                ],
                self.lateral,
            )
            self.strip(
                17 + offset,
                "forward",
                24,
                [
                    (gain, pose(elbow=e, armTurn=36))
                    for e, gain in [(66, 0.22), (112, 0.56), (144, 1.0)]
                ],
                self.elbow,
            )
            self.strip(
                37 + offset,
                "forward",
                12,
                [
                    (gain, pose(hipFlex=f, hipOut=16, knee=k))
                    for f, k, gain in [(54, 47, 0.32), (81, 74, 0.68), (105, 72, 1.0)]
                ],
                self.hip,
            )
            self.strip(
                40 + offset,
                "forward",
                20,
                [
                    (gain, pose(knee=e))
                    for e, gain in [(72, 0.22), (106, 0.47), (137, 1.0)]
                ],
                self.knee,
            )
        for s in (1, -1):
            self.strip(
                11,
                "forward" if s == 1 else "reverse",
                16,
                [
                    (s * g, dict(headTurn=s * b, neckTurn=s * a))
                    for a, b, g in [(29, 16, 0.4), (44, 28, 1.0)]
                ],
                self.collar,
            )
        return Library(self.rig, self.keys)


if __name__ == "__main__":
    import argparse
    from pathlib import Path
    from replay import load_fit
    from pose_shapes import RestField

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    folder = args.directory
    if args.output.exists() or args.output.suffix != ".npz":
        parser.error("select a new private .npz file")
    rig = load_fit(folder / "neutral.npz")
    with np.load(folder / "surface.npz") as f, np.load(
        folder / "binding.npz"
    ) as weights:
        mesh = RestField(
            rig,
            f["rest"],
            f["triangles"],
            f["shells"],
            np.load(folder / "local.npy"),
            weights["weights"],
        )
    result = Sculpt(mesh).build()
    result.save(args.output)
