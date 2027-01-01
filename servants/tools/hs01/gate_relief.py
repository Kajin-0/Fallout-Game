"""Local material fairing and hinge relief for a fixed, articulated surface.

All coordinates are metres. No timeline, clip type, view or contact input.
The pressure side of a crease has much less room than its outer cap.
"""
import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import splu
from skin76 import norm, smooth
from thorax import normalized


def angle(u, v):
    return np.rad2deg(np.arccos(np.clip(normalized(u) @ normalized(v), -1, 1)))


class Diffusion:
    """Screened diffusion on the material surface with a soft border.

    Use positive cotangent weights. Preserve the broad form with the
    first residual of the diffusion and blend only inside the edit.
    """
    def __init__(self, vertices, faces, width, active):
        count = len(vertices)
        area = np.zeros(count)
        weights = csr_matrix((count, count))
        for channel in range(3):
            k, a, b = np.roll(faces, channel, axis=1).T
            u, v = vertices[a]-vertices[k], vertices[b]-vertices[k]
            twice = norm(np.cross(u, v))
            cot = (u*v).sum(1) / np.maximum(twice, 1.e-13)
            np.add.at(area, k, twice/6)
            weights += csr_matrix((cot/2, (a,b)), shape=(count, count))
        weights += weights.T
        weights.data = weights.data.clip(0.005, 15.)
        mass = np.maximum(area, 1.e-10)/width**2
        matrix = diags(weights.sum(axis=1).A1+mass) - weights
        self.ids = np.flatnonzero(active)
        self.border = np.flatnonzero(~active)
        self.apply = splu(matrix[active][:,active].tocsc()).solve
        self.edge = matrix[active][:,~active]
        self.mass = mass[active,None]

    def displacements(self, v, amount):
        bias = self.edge @ v[self.border]
        first = self.apply(self.mass*v[self.ids]-bias)
        second = self.apply(self.mass*first-bias)
        return first-v[self.ids]+amount*(first-second)


def leg_delta(xyz, rest, h, k, b, ankle_turn, base):
    """Transport a patella arc, lateral pads and proximal calf through a hinge."""
    u, d = normalized(k-h), normalized(b-k)
    bend = angle(u, d)
    pressure = smooth((bend-39)/82)
    lateral = normalized(np.cross(u,d))
    front = normalized(u-d)
    hip0, knee0, boot0 = base
    up0 = normalized(hip0-knee0)
    down0 = normalized(boot0-knee0)
    ahead = normalized(-up0-down0)
    out = normalized(np.cross(-up0,down0))
    q = rest-knee0
    dist = norm(q)
    # A broad upper arc, fading along both shafts. Leave the hollow open.
    knee = smooth((.204-dist)/.147)
    cap = smooth((q@ahead+.098)/.122)
    drift = (knee*pressure*(.003+.012*cap))[:,None]*front
    side = (q@out)*(.085*knee)*pressure
    drift += side[:,None]*lateral
    # Restore the two flanks of the calf and the anterior thigh. Work in
    # transported axes so the rear of the calf cannot expand into the knee.
    calf = q@down0
    cover = smooth((calf-.083)/.101)*smooth((.377-calf)/.106)
    radius = np.clip((q@out)/.067, -1, 1)
    drift += (.005*cover*pressure*radius)[:,None]*lateral
    shin = normalized(np.cross(d,lateral))
    drift += (.004*cover*pressure*smooth((q@ahead+.06)/.068))[:,None]*shin
    thigh = q@up0
    pad = smooth((thigh-.043)/.13)*smooth((.385-thigh)/.13)
    crest = normalized(np.cross(u,lateral))
    drift += (.005*pressure*pad*smooth((q@ahead+.014)/.084))[:,None]*crest
    # Carry the plantar part of the boot as one piece and release over the cuff.
    sole = smooth((.114-rest[:,2])/.080)
    boot = b+(rest-boot0)@ankle_turn.T
    return (1-sole[:,None])*drift + sole[:,None]*(boot-xyz)


def rocker(pitch, limit=69., band=1.):
    """Smoothly share heel lift beyond the shoe's rollover with its toe."""
    if band <= 0:
        raise ValueError('nonpositive band')
    t = np.clip((-pitch-limit+band)/(2*band), 0., 1.)
    return -limit if pitch < -limit-band else pitch+band*t*t


def toe_box(rest, pivot, foot, toe):
    """Local plantar flexion displacement around a fixed toe pivot."""
    tip = smooth((rest[:,1]-pivot[1]+.047)/.086)
    tip *= smooth((.112-rest[:,2])/.072)
    return tip[:,None]*((rest-pivot) @ (toe-foot).T)
