"""Opt-in right sleeve and printed back panel finish for R16 review bakes."""

import numpy as np
from scipy.sparse import csr_matrix, diags, eye
from scipy.sparse.linalg import splu
from scipy.spatial.distance import cdist

from body_motion import rigid_matrix
from vault_collar_fire import CollarVaultFire, ramp


class Sleeve:
    """Screen displacement on connected cloth, preserving local edge rotations."""

    def __init__(self, rest, faces, weights, protected):
        x, y, z = rest.T
        # Opposite sides of a folded sleeve can be spatial neighbours.
        # Only mesh edges transmit corrections across the panel.
        field = (
            ramp((x - 0.147) / 0.062) * ramp((0.353 - x) / 0.065)
            * ramp((1.452 - z) / 0.090) * ramp((z - 1.145) / 0.084)
            * ramp((0.081 - y) / 0.093)
        )
        field[protected] = 0
        sel = self.index = np.flatnonzero(field)
        u = faces.ravel()
        v = np.roll(faces, 1, axis=1).ravel()
        hit = (field[u] > 0) | (field[v] > 0)
        i, j = np.unique(np.sort(np.c_[u[hit], v[hit]], axis=1), axis=0).T
        edge = rest[j] - rest[i]
        length = np.maximum(np.linalg.norm(edge, axis=1), 0.002)
        w = (length / 0.010) ** -1.3
        n = len(x)
        adj = csr_matrix((np.tile(w, 2), (np.r_[i, j], np.r_[j, i])), (n, n))
        gain = 55 * field**2 / np.maximum(adj.sum(axis=1).A1, 1)
        op = diags(gain) @ adj
        system = diags(1 + op.sum(axis=1).A1) - op
        self.factor = splu(system[sel][:, sel].tocsc())
        self.residual = (eye(n, format="csr") - system)[sel]
        # Integrate the weighted rigid motion of each edge. The torso is
        # the reference frame. Exterior vertices are fixed boundary data.
        self.guides = {}
        for b in (4, 5, 6):
            influence = (weights[i, b] + weights[j, b]) * 0.5
            flow = (w * influence)[:, None] * edge
            divergence = np.column_stack([
                np.bincount(i, d, minlength=n) - np.bincount(j, d, minlength=n)
                for d in flow.T
            ])
            self.guides[b] = divergence[sel] * gain[sel, None]

    def offset(self, rest, local, rotations):
        rhs = self.residual @ (local - rest)
        for bone, guide in self.guides.items():
            rhs -= guide @ (rotations[bone].T @ rotations[1] - np.eye(3))
        return 0.85 * self.factor.solve(rhs)


class SleeveVaultFire(CollarVaultFire):
    """Retain P05.11 controls and cloth outside two rest-space masks."""

    def __init__(self, masters, name):
        super().__init__(masters, name)
        self.rest_points = rest = self.source.v.astype(float)
        weights = np.zeros((len(rest), self.w.shape[1]))
        weights[self.source.body] = self.w
        self.sleeve = Sleeve(rest, self.faces, weights, self.source.keep)
        x, y, z = rest.T
        # Feather inside the back panel, below the neck and medial to
        # the left scapula. Retain the printed surface and original UVs.
        panel = (
            ramp((z - 1.328) / 0.09) * ramp((1.523 - z) / 0.03)
            * ramp((-y - 0.097) / 0.041) * ramp((0.147 - x) / 0.030)
            * ramp((x + 0.136) / 0.067) * ~self.source.keep
        )
        # Leave the approved left ridge and every triangle touching it alone.
        ridge = np.linalg.norm(rest - [-0.165, -0.108, 1.491], axis=1)
        panel *= ramp((ridge - 0.083) / 0.044)
        panel[self.faces[(ridge[self.faces] <= 0.083).any(axis=1)]] = 0
        h = self.printed = np.flatnonzero(panel)
        self.fade = panel[h, None]
        blur = np.exp(-0.5 * (cdist(rest[h], rest[h]) / 0.026) ** 2)
        self.filter = 0.75 * blur / blur.sum(axis=1, keepdims=True) + 0.25 * np.eye(len(h))
        self.limits = {}

    def restore(self, key, index, m, row):
        super().restore(key, index, m, row)
        self.raising = key if key in ("huntingRifle/Raise", "huntingRifle/RaiseHigh") else None

    def yaw(self):
        return np.arctan2(self.prop[2][1, 0], self.prop[2][0, 0])

    def calibrate(self, takes):
        """Capture each take's unchanged endpoints in thorax space before baking."""
        for clip in ("Raise", "RaiseHigh"):
            key = "huntingRifle/" + clip
            samples = []
            for i in (0, len(takes[key]) - 1):
                self.restore(key, i, *takes[key][i])
                surface = super().deform()
                chest = rigid_matrix(self.matrices(), self.neutral)[1]
                local = (surface[self.printed] - chest[:3, 3]) @ chest[:3, :3]
                samples.append((self.yaw(), local))
            if samples[0][0] <= samples[1][0]:
                raise ValueError("Expected the R16 carry to aim turn")
            self.limits[key] = samples

    def deform(self):
        v = super().deform()
        if not self.finish:
            return v
        tr = rigid_matrix(self.matrices(), self.neutral)
        chest = tr[1, :3, :3]
        local = (v - tr[1, :3, 3]) @ chest
        offset = self.sleeve.offset(self.rest_points, local, tr[:, :3, :3])
        v[self.sleeve.index] += self.finish * (offset @ chest.T)
        if self.raising:
            (a, carry), (b, aim) = self.limits[self.raising]
            t = np.clip((self.yaw() - b) / (a - b), 0.0, 1.0)
            # Keep interpolation into discharge off the back panel.
            gate = ramp(t / 0.17)
            # Reversible in both directions and independent of playback rate.
            t = 0.65 * ramp(t) + 0.35 * t
            diff = aim + t * (carry - aim) - local[self.printed]
            correction = gate * self.fade * (self.filter @ diff)
            v[self.printed] += correction @ chest.T
        return v
