"""Independent body checks on the actual post-corrective support sleeve."""

import numpy as np
from scipy.spatial import ConvexHull


class Envelope:
    def __init__(self, q):
        # Select once from the bind. Never reselect based on the result.
        self.markers = {}
        for j, radius in ((9, 0.210 if q.power else 0.142), (10, 0.10), (11, 0.082)):
            distance = np.linalg.norm(q.v - q.home[j], axis=1)
            weight = q.w[:, 8 if j == 9 else 9 : 11].sum(1)
            ids = np.flatnonzero((weight > (0.45 if j == 9 else 0.55)) & (distance < radius))
            if len(ids) < 20:
                raise ValueError((q.name, j, "missing fabric support"))
            x = q.v[ids].astype(float)
            self.markers[j] = ids, x - x.mean(0), q.home[j] - x.mean(0)
        self.bind = ConvexHull(q.v[self.markers[9][0]]).volume
        self.minimum = -40 if q.power else 3
        self.maximum = 1.9 if q.power or q.name == "Jacket" else 1.45

    def measure(self, pose, body):
        result = {}
        for j, name in ((9, "shoulder"), (10, "elbow"), (11, "wrist")):
            ids, x, offset = self.markers[j]
            y = body[ids]
            # Transport the local joint centre with a least-squares rigid
            # fit to the posed fabric. Report the residual in millimetres.
            u, _, vt = np.linalg.svd(x.T @ (y - y.mean(0)))
            if np.linalg.det(u @ vt) < 0:
                u[:, 2] *= -1
            marker = y.mean(0) + offset @ u @ vt
            centre = pose[j, :3, 3]
            result[name + "_mm"] = np.linalg.norm(marker - centre) * 1000
            if j == 9:
                hull = ConvexHull(y)
                eq = hull.equations
                result["inset_mm"] = -max(eq[:, :3] @ centre + eq[:, 3]) * 1000
                result["cap_ratio"] = hull.volume / self.bind
        return result

    def accepts(self, stats):
        # For the separate T51b pauldron, the bind socket is behind
        # the open shell by 56 mm. Require improvement over that rest
        # offset. The other sleeves must enclose the joint itself.
        return (
            stats["inset_mm"] >= self.minimum
            and 0.76 <= stats["cap_ratio"] <= self.maximum
            and stats["shoulder_mm"] <= 80
            and stats["elbow_mm"] <= 27
            and stats["wrist_mm"] <= 15
        )


def measure(q, pose, body):
    if not hasattr(q, "_support_envelope"):
        q._support_envelope = Envelope(q)
    envelope = q._support_envelope
    stats = envelope.measure(pose, body)
    return envelope.accepts(stats), stats
