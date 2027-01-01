"""Curved scapulothoracic guide for the existing 76-frame human tree.

The blade guide is a material landmark on the back. The skeleton's scapula
origin is the AC pivot. These are not interchangeable. Coordinates in m.
"""
import numpy as np
from kinematics import SIDES, vecrot, apply, transpose
from motion import Motion


def normalized(a):
    n = np.linalg.norm(a, axis=-1, keepdims=True)
    if np.any(n < 1e-10):
        raise ValueError("Degenerate girdle")
    return a / n


def shortest(u, v):
    """Rotate two nonopposed directions by their shortest arc."""
    u, v = np.broadcast_arrays(normalized(u), normalized(v))
    cross = np.cross(u, v)
    dot = np.sum(u * v, axis=-1)
    if np.any(dot < -0.99999):
        raise ValueError("Outside girdle range")
    skew = np.cross(np.eye(3), cross[..., None, :])
    return np.eye(3) + skew + (skew @ skew) / (1 + dot[..., None, None])


def blade(center, sign, radii, angle, glide, rise):
    """Return the tracked point and change of tangent heading on an ellipse."""
    width, depth = radii
    t = np.deg2rad(angle + glide)
    point = center + np.stack((sign * width * np.sin(t), -depth * np.cos(t), rise), -1)
    yaw = np.arctan2(depth * np.sin(t), width * np.cos(t))
    home = np.deg2rad(angle)
    original = np.arctan2(depth * np.sin(home), width * np.cos(home))
    return point, sign * np.rad2deg(yaw - original)


class ThoraxMotion(Motion):
    """Preserve the original validation policy, limbs, twists and absolute swing.

    The fitted ribs are a guide, not an additional bone. Clavicle->AC,
    AC->socket and the virtual sternum->socket span are all inextensible.
    """
    def __init__(self, rig, *, width=0.187, depth=0.121, angle=38.0):
        super().__init__(rig)
        self.radii = np.asarray([width, depth])
        if np.min(self.radii) <= 0 or not 0 < angle < 90:
            raise ValueError("Rib guide")
        self.angle = angle
        self.center = rig.points[7] + [0, 0.027, -0.031]

    def guide(self, side, sign, d):
        def delta(k):
            return d[side][k] - self.base[side][k]

        j = self.rig.index["clavicle." + side]
        sc, ac, socket = self.rig.points[j:j + 3]
        pro = -delta("clavBack")
        # Reduce retraction for abduction and let the blade accompany forward reach.
        pro = pro * (0.84 + 0.38 * np.tanh(pro / 5))
        lift = delta("clavLift")
        up = delta("scapUp")
        tilt = delta("scapTilt")
        glide = delta("scapForward") + 0.29 * pro
        z = np.zeros_like(up)
        home, _ = blade(self.center, sign, self.radii, self.angle, z, z)
        moved, yaw = blade(self.center, sign, self.radii, self.angle, glide,
                           0.00068 * up + 0.00036 * glide)
        turn = vecrot(z=yaw) @ vecrot(y=-sign * up) @ vecrot(x=tilt * 0.70)
        collar = vecrot(z=sign * pro) @ vecrot(y=-sign * lift)
        target = sc + apply(collar, socket - sc)
        guided = moved + apply(turn, target - home)
        # Reach sphere, then close the two physical links on the AC circle.
        axis = socket - sc
        unit = normalized(axis)
        ray = normalized(target + 0.32 * (guided - target) - sc)
        head = sc + np.linalg.norm(axis) * ray
        along = (ac - sc) @ unit
        radius = np.linalg.norm(ac - sc - along * unit)
        wish = head + apply(turn, ac - socket) - sc
        aa = sc + along * ray + radius * normalized(wish - ray * (wish * ray).sum(-1, keepdims=True))
        clav = shortest(ac - sc, aa - sc)
        roll = np.deg2rad(0.58 * delta("clavSpin"))
        from scipy.spatial.transform import Rotation
        clav = clav @ Rotation.from_rotvec(roll[:, None] * normalized(ac - sc)).as_matrix()
        scap = shortest(apply(turn, socket - ac), head - aa) @ turn
        return clav, scap, home, moved, turn, head

    def evaluate(self, controls):
        p, a, delta, d = super().evaluate(controls)
        rig = self.rig
        for side, sign in SIDES:
            j = rig.index["clavicle." + side]
            clav, scap, home, moved, turn, head = self.guide(side, sign, d)
            thorax = a[:, 7] @ rig.A[7].T
            parent = a[:, 7]
            for i, target in ((j, thorax @ clav @ rig.A[j]),
                              (j+1, thorax @ scap @ rig.A[j+1]),
                              (j+2, a[:, j+2])):
                delta[:, i] = transpose(parent @ rig.local[i]) @ target
                parent = target
            d[side].update(bladeHome=home, blade=moved, bladeRotation=turn, socket=head)
        p, a = rig._forward(delta, p[:, 0] - rig.points[0])
        return p, a, delta, d
