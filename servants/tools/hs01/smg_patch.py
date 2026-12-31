"""Conservative bind-space patch recovery for triangle contacts. No mesh edits."""

import numpy as np
from scipy.spatial import cKDTree

from skin76 import smooth


class Patches:
    def __init__(self, rest, face, skin, triangles):
        self.r = rest
        self.f = triangles
        self.lock = np.ones(len(rest), bool)
        self.lock[skin] = False
        self.lock[face] = True
        self.tree = cKDTree(rest)

    def correct(self, posed, blocked, limit=0.014):
        """Estimate one proper transform on each local fold. Blend only
        the displacement field in the outer collar. Keep the original detail.
        A fresh triangle test is mandatory after use.
        """
        if not len(blocked):
            return posed
        pair = self.f[blocked]
        a, b = self.r[pair].mean(2).transpose(1, 0, 2)
        centers = ((a + b) * 0.5)[np.linalg.norm(a - b, axis=1) < 0.050]
        if not len(centers):
            return posed
        centers = centers[np.argsort(centers[:, 2], kind="stable")]
        fixes = []
        while len(centers) and len(fixes) < 32:
            use = np.linalg.norm(centers - centers[0], axis=1) < 0.044
            center = centers[use].mean(0)
            centers = centers[~use]
            i = np.array(self.tree.query_ball_point(center, 0.061), dtype=int)
            r = self.r[i]
            v = posed[i]
            dist = np.linalg.norm(r - center, axis=1)
            w = smooth((0.055 - dist) / 0.037)
            w *= 1 + 8 * self.lock[i]
            if w.sum() < 1:
                continue
            w /= w.sum()
            t = w @ r
            u = w @ v
            U, _, V = np.linalg.svd(((r - t) * w[:, None]).T @ (v - u))
            if np.linalg.det(U @ V) < 0:
                U[:, 2] *= -1
            disp = (r - t) @ (U @ V) + u - v
            gain = smooth((0.061 - dist) / 0.036) * (~self.lock[i])
            gain *= smooth((limit * 2.5 - np.linalg.norm(disp, axis=1)) / (limit * 1.5))
            fixes.append((i, disp, gain))
        out = posed.copy()
        influence = np.zeros(len(posed))
        for i, d, w in fixes:
            tot = influence[i] + w
            out[i] += (d - (out[i] - posed[i])) * (w / np.maximum(1.0, tot))[:, None]
            influence[i] = tot
        return out
