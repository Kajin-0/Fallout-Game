"""Offline R16 cloth correction for the fixed P05.10 rifle controls."""

import numpy as np
from body_motion import rigid_matrix
from scipy.sparse import csr_matrix, diags, eye
from scipy.sparse.csgraph import dijkstra
from scipy.sparse.linalg import splu
from vault_draped_fire import DrapedVaultFire


def ramp(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


class CollarVaultFire(DrapedVaultFire):
    def __init__(self, masters, name):
        if name != "Vault":
            raise ValueError("Expected the approved male Vault source")
        super().__init__(masters, name)
        s = self.source
        rest = s.v.astype(float)
        x, y, z = rest.T
        # In the verified neutral buffer, the collar extends into the
        # conservative two-ring protection margin. Keep the chin, skin
        # above the neckline and the entire upper head rigid.
        cloth = (z < 1.551) & ((y < 0.054) | (z < 1.537))
        self.fabric = cloth & s.keep
        self.fixed = s.keep & ~cloth
        if self.fabric.sum() != 1318 or self.fixed.sum() != 5814:
            raise ValueError("Unexpected R16 garment boundary")
        # Surface distance from the fixed neckline along the garment.
        a = self.faces.ravel()
        b = np.roll(self.faces, 1, axis=1).ravel()
        pair = np.unique(np.sort(np.column_stack([a, b]), axis=1), axis=0)
        i, j = pair.T
        edges = csr_matrix(
            (np.linalg.norm(rest[i] - rest[j], axis=1), (i, j)), (len(x), len(x))
        )
        reach = dijkstra(
            edges,
            directed=False,
            indices=np.flatnonzero(self.fixed),
            min_only=True,
            limit=0.18,
        )

        # Chest takes the back panel and the lettering. Each clavicle
        # carries the cap toward its own shoulder pivot.
        field = ramp((z - 1.356) / 0.111) * ramp((0.338 - np.abs(x)) / 0.135)
        # Leave the existing anterior axillary fold at the sleeve seam
        # intact. Return smoothly to the deltoid above it.
        fold = ramp((-x - 0.131) / 0.057) * ramp((y + 0.038) / 0.051)
        field *= 1 - fold * (1 - ramp((z - 1.399) / 0.066))
        field[~cloth] = 0
        take = self.patch = np.flatnonzero(field > 0)

        self.opacity = field[take, None]
        pipe = np.linalg.norm(rest[take] - [-0.075, -0.089, 1.547], axis=1)
        self.piping = ramp((pipe - 0.010) / 0.036)[:, None]

        self.neck = ramp(1 - reach[take] / 0.158)[:, None]
        self.arm = ramp((np.abs(x[take]) - 0.103) / 0.176)[:, None] * 0.6
        self.stations = np.where(x[take] < 0, 8, 4)
        self.base = rest[take]
        # Screened harmonic displacement in the chest frame. Dirichlet
        # neighbours pin the inner neckline and surrounding unedited suit.
        A = edges + edges.T
        A.data = 1 / np.maximum(A.data, 0.003) ** 1.5
        degree = A.sum(axis=1).A1
        # Preserve piping and moderate the change of curvature across
        # the large, relatively sparse triangles of the scapula.
        self.average = diags(1 / np.maximum(degree[take], 1)) @ A[take]
        self.gate = self.opacity * ramp((reach[take, None] - 0.022) / 0.035)
        gain = 16 * field**2
        op = diags(gain / np.maximum(degree, 1)) @ A
        mat = diags(1 + op.sum(axis=1).A1) - op
        self.solver = splu(mat[take][:, take].tocsc())
        self.boundary = eye(len(x), format="csr")[take] - mat[take]
        # Shallow strokes along the left trapezius and deltoid in
        # rest metres. Their directions rotate with the thorax.
        self.slope = (
            np.maximum(
                0,
                1
                - ((x[take] + 0.17) / 0.129) ** 2
                - ((y[take] + 0.068) / 0.15) ** 2
                - ((z[take] - 1.486) / 0.127) ** 2,
            )
            ** 2
        )
        self.cap = (
            np.maximum(
                0,
                1
                - ((x[take] + 0.235) / 0.112) ** 2
                - ((y[take] + 0.036) / 0.15) ** 2
                - ((z[take] - 1.427) / 0.12) ** 2,
            )
            ** 2
        )

    def deform(self):
        v = super().deform()
        if not self.finish:
            return v
        p = self.patch
        before = v[p].copy()
        trans = rigid_matrix(self.matrices(), self.neutral)

        def move(j):
            return self.base @ trans[j, :3, :3].T + trans[j, :3, 3]

        chest = move(1)
        cap = np.where(self.stations[:, None] == 8, move(8), move(4))
        panel = chest + self.arm * (cap - chest)
        panel += self.neck * (move(3) - panel)
        panel += self.slope[:, None] * (trans[1, :3, :3] @ [-0.003, 0.001, -0.006])
        panel += self.cap[:, None] * (trans[1, :3, :3] @ [-0.006, 0.013, 0.004])
        origin = self.source.v @ trans[1, :3, :3].T + trans[1, :3, 3]
        trial = v - origin
        trial[p] += self.opacity * (panel - v[p])
        trial[p] += self.solver.solve(self.boundary @ trial)
        v[p] += self.finish * self.piping * (origin[p] + trial[p] - v[p])
        centre = self.average @ v
        v[p] += self.finish * self.gate * 0.28 * (centre - v[p])
        # The shared carry endpoint is frozen. Spread the cloth change
        # over the turn out of carry and its reverse, otherwise the 13
        # changes shape all at once. Use actor-space prop yaw, independent
        # of camera or timeline. At aim and throughout firing this is zero.
        mount = self.prop[2]
        yaw = np.degrees(np.arctan2(mount[1, 0], mount[0, 0]))
        v[p] += (before - v[p]) * ramp((yaw - 1.0) / 85.0)
        # The parent audited its entire rigid envelope *before* the
        # textile pass. Independently check the final non-cloth subset.
        fixed = self.fixed
        ref = self.source.v[fixed].astype(float) @ trans[3, :3, :3].T + trans[3, :3, 3]
        err = np.linalg.norm(v[fixed] - ref, axis=1).max()
        if not np.isfinite(v[p]).all() or err > 1.0e-11:
            raise ValueError("Invalid final cloth or rigid head placement")
        self.metrics[-1]["post_cloth_rigid_error"] = float(err)
        return v
