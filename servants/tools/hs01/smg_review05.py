"""Review-only surface and removable-part replay. No renderer or asset lookup."""

import numpy as np
from smg_fold import Sleeve
from smg_patch import Patches
from smg_exchange import seat
from smg_track import interpolate
from skin76 import smooth


def exchange(bank, key, t, base, center):
    """Sample the two authored paths. The old part is stationary at the landing
    key while the incoming part begins a new path. Never interpolate the two
    independent rigid instances into each other.
    """
    i = key
    a = bank[i]
    b = bank[min(i + 1, len(bank) - 1)]
    j = i + t
    if not 2 < j < 13:
        q = seat(base, center)
        return np.array([q, q]), 0
    if j == 11:
        return a.copy(), 2
    if j <= 3:
        r = seat(base, center, 0.135 * (j - 2))
    elif j >= 12:
        r = seat(base, center, 0.115 * (13 - j))
    elif i == 3:
        r = interpolate(seat(base, center, 0.135), b[0], t)
    elif i == 11:
        r = interpolate(a[1], seat(base, center, 0.115), t)
    else:
        r = interpolate(a[0], b[0], t)
    return np.array([r, r]), 1


def fractions(name, tag, i, dst, resident):
    """Probe the existing intervals, including wrap and directed branch joins."""
    mode = tag == "Inspect" and dst == tag
    extra = mode and 1 <= i <= 14
    crit = (
        (mode and i in (2, 3, 10, 11, 12))
        or (
            tag == "Run"
            and dst == tag
            and i in (0, 1, 8, 9, 10, 11, 18, 19)
            and resident
        )
        or (tag == "Unequip" and name == "LongHair" and i >= 7)
        or (tag == "Reel" and name == "T51b" and i < 4)
    )
    if crit:
        return np.arange(1, 8) / 8
    return (
        [0.25, 0.5, 0.75]
        if extra
        or (name == "Vault" and tag in ("Fire", "FireHigh", "Inspect"))
        or (tag == "React" and name == "LongHair")
        else [0.5]
    )


class Dress:
    """Adapter q supplies original skin, gate, mesh groups and paired BVH."""

    def __init__(self, q):
        self.q = q
        self.cool = None
        self.patch = Patches(q.v, q.head, q.body, q.f)
        self.fold = None
        self.cuffs = []
        self.push = []
        if q.name != "Vault":
            w = q.skin.w
            self.fold = Sleeve(q.g, q.v, q.body, w)
            for i in [20, 52]:
                att = w[:, i - 3 : i + 17].sum(1).A1
                length = np.linalg.norm(q.v - q.g.points[i], axis=1)
                if q.primary:
                    coef = (
                        smooth((att - 0.25) / 0.65)
                        * smooth((0.1 - length) / 0.06)
                        * (q.shells == 0)
                    )
                    j = np.where(coef > 0)[0]
                    self.cuffs.append((i, j, coef[j, None]))
                if i == 52:
                    self.push = (
                        smooth((att - 0.12) / 0.68) * smooth((0.31 - length) / 0.162)
                    )[:, None]
        else:
            self.push = smooth(
                (0.266 - np.linalg.norm(q.v - q.g.points[52], axis=1)) / 0.114
            )[:, None]
        self.push[q.head] = 0

    def drape(self, p, b):
        q = self.q
        v = q.skin.deform(p, b)
        if self.fold:
            v = self.fold.apply(v, p, b)
            if q.name != "T51b":
                for i, j, m in self.cuffs:
                    v[j] -= m * 0.012 * b[i, :, 1]
        return v

    def settle(self, v, prop, part, close):
        # Test articulated and integrated hands against the same rigid component.
        q = self.q
        if not close:
            return v, 0.0
        t, B = part[:3], part[3:].reshape(3, 3)
        use = np.flatnonzero(self.push[:, 0] > 0.5)
        w = (v[use] - t) @ B + np.array([0.0, 0.216, -0.075])
        # Capsule of the support hand alongside the magazine, including wrist cuff.
        rel = w[:, 1] - 0.211 + 0.21 * w[:, 2]
        distance = np.maximum(
            np.maximum(abs(rel) - 0.032, 0), np.maximum(0, abs(w[:, 2] + 0.135) - 0.12)
        )
        cut = w[:, 0] - 0.98 * distance
        hit = (distance < 0.044) & (w[:, 0] < 0.086)
        if not hit.any():
            return v, 0.0
        delta = float(np.clip(0.0178 + cut[hit].max(), -0.009, 0.048))
        return v - self.push * B[:, 0] * delta, delta

    def repair(self, v, p, b, prop, lock):
        q = self.q
        r, raw, f = q.policy.assess(v, p, b)
        init = r["blocked_pairs"]
        if not init or lock or (q.name == "Workwear" and init > 500):
            return v, (r, raw, f), 0
        u = self.patch.correct(v, raw["bad"][~f])
        if u is v:
            return v, (r, raw, f), 0
        r2, a, g = q.policy.assess(u, p, b)
        if (
            r2["blocked_pairs"] < init
            and r2["nested"] <= r["nested"]
            and r2["span_mm"] <= max(r["span_mm"] + 4, 20)
            and not len(q.pairs(u, prop))
        ):
            return u, (r2, a, g), 1
        return v, (r, raw, f), 0
