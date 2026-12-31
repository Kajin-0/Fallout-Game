"""Review-only deformation field in the measured R16 bind space.
Uses compact quadratic B-spline support and a screened Poisson solve.
The two layers of the belt and the sleeve crease have local correctives.
The response switch is for diagnostics only. Admission always requires
the original full-body Gate following deformation.
"""

import numpy as np
from scipy.sparse import coo_matrix, diags, csr_matrix
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation
from skin76 import Skin, smooth, norm
from scipy.spatial import cKDTree


class Field:
    compliance = 1.0

    def __init__(self, rig, rest, faces, shells, local, base, spacing=0.034, radius=0.24, spread=0.048):
        if not np.array_equal(shells == 0, np.arange(len(rest)) < np.sum(shells == 0)):
            raise ValueError("Expected contiguous body before hand shells")
        self.rig = rig
        self.v = rest
        n = self.n = int(np.sum(shells == 0))
        v = rest[:n]
        x, y, z = v.T
        self.base = Skin(rig, rest, base)

        lo = v.min(0)
        g = (v - lo) / spacing
        center = np.floor(g + 0.5).astype(int)
        o = np.array(list(np.ndindex(3, 3, 3))) - 1
        dims = tuple(center.max(0) + 3)
        ids = center[:, None, :] + o + 1
        ind = np.ravel_multi_index(tuple(ids.transpose(2, 0, 1)), dims)
        # Controls in different material lobes can be close spatially.
        side = (x < 0).astype(int)
        sleeve = (
            (abs(x) > 0.226)
            & (z < 1.276)
            & (z > 0.815)
            & (local[:n, 12:21].sum(1) + local[:n, 44:53].sum(1) > 0.32)
        )
        sleeve |= (abs(x) > 0.253) & (z > 0.84) & (z < 1.22)
        leg = (z < 0.883) & ~sleeve
        zgrid = (ids[:, :, 2] - 1) * spacing + lo[2]
        tag = np.where((sleeve[:, None]) & (zgrid < 1.192), 1 + side[:, None], 0)
        tag = np.where((zgrid < 0.79) & (leg[:, None]), 3 + side[:, None], tag)
        stride = np.prod(dims)
        flat, reverse = np.unique(ind + tag * stride, return_inverse=True)
        group = flat // stride
        flat = flat % stride
        nodes = np.array(np.unravel_index(flat, dims)).T
        r = (nodes - 1) * spacing + lo
        dx = np.abs(ids - 1 - g[:, None, :])
        factors = np.where(dx < 0.5, 0.75 - dx**2, 0.5 * (1.5 - dx) ** 2).prod(-1)
        N = len(r)
        self.sample = csr_matrix(
            (factors.ravel(), reverse.ravel(), np.arange(n + 1) * 27), shape=(n, N)
        )
        w = local[:n].copy()
        # mask off the radial collar in the inherited head partition
        self.face = (w[:, 11] > 0.98) & ((z > 1.555) | ((z > 1.525) & (y > 0.072)))
        # Drive the garment with the upper ribcage. Reapply the neck's net
        # rigid displacement around its moving pivot after the field solve.
        w[:, 7] += w[:, 8:12].sum(1)
        w[:, 8:12] = 0
        self.head = smooth((z - 1.475) / 0.078)
        self.head[self.face] = 1
        self.pin = smooth((0.337 - z) / 0.151)
        # Rigid border and hand joins
        for j, s in ((14, 1), (46, -1)):
            d = norm(v - rig.points[j + 6])
            self.pin = np.maximum(self.pin, 1 - smooth((d - 0.052) / 0.095))
            own = (
                smooth((s * x - 0.175) / 0.066)
                * smooth((1.403 - z) / 0.17)
                * smooth((z - 1.06) / 0.103)
            )
            own = np.maximum(own, (sleeve & (x * s > 0) & (z < 1.255)).astype(float))
            extra = own * w[:, 1:12].sum(1)
            w[:, 1:12] *= 1 - own[:, None]
            w[:, j + 2] += extra

        # Area-normalized projection of influences to the occupied volume.
        t = faces[shells[faces[:, 0]] == 0]
        a, b, c = v[t].transpose(1, 0, 2)
        mass = np.bincount(t.ravel(), weights=np.repeat(norm(np.cross(b - a, c - a)), 3), minlength=n)
        mat = self.sample.T @ diags(mass)
        masks = mat @ w

        tree = cKDTree(r)
        adj = tree.sparse_distance_matrix(tree, spread * 2.2, output_type="coo_matrix")
        adj.data = np.exp(-0.5 * (adj.data / spread) ** 2)

        def valid(i, j):
            high = np.maximum(r[i, 2], r[j, 2])
            low = np.minimum(r[i, 2], r[j, 2])
            group_max = np.maximum(group[i], group[j])
            return (group[i] == group[j]) | (
                (np.minimum(group[i], group[j]) == 0)
                & np.where(group_max <= 2, high >= 1.192, (high >= 0.79) & (low < 0.79))
            )

        adj.data *= valid(adj.row, adj.col)
        masks = adj.tocsr() @ masks
        masks /= masks.sum(1)[:, None]
        masks[masks < 1.0e-6] = 0
        masks /= masks.sum(1)[:, None]
        # control discontinuity at split
        xx, yy, zz = r.T
        for j, sign in ((14, 1), (46, -1)):

            under = (
                smooth((1.38 - zz) / 0.16)
                * smooth((zz - 1.145) / 0.089)
                * smooth((sign * xx - 0.074) / 0.102)
            )
            # split the arm at the fold
            part = group == 1 + (sign == -1)
            weight = masks[:, j - 2 : j + 6].sum(1)
            test = np.where(
                part, 1.0, np.where(group == 0, smooth((sign * xx - 0.184) / 0.065), weight)
            )
            q = under * (test - weight)
            masks[:, j - 2 : j + 6] *= np.where(q < 0, 1 + q / (weight + 1e-14), 1)[:, None]
            masks[:, :12] *= np.where(q > 0, np.maximum(1 - q / (masks[:, :12].sum(1) + 1e-14), 0), 1)[
                :, None
            ]
            masks[:, j + 2] += np.maximum(q, 0)
            masks[:, 6] -= np.minimum(q, 0)
        masks /= masks.sum(1)[:, None]
        self.bone = Skin(rig, r, masks)
        self.w = self.bone.w
        i, j = cKDTree(nodes).query_pairs(1.005, output_type="ndarray").T
        ok = valid(i, j) & (flat[i] != flat[j])
        i, j = i[ok], j[ok]
        # limit coupling of trunk to inner sleeve, preserve shoulder cap
        mid = 0.5 * (r[i] + r[j])
        sx, sy, sz = mid.T
        along = smooth((1.45 - sz) / 0.161) * smooth((sz - 1.02) / 0.133)
        seam = 1 - 0.998 * smooth((0.115 - np.abs(np.abs(sx) - 0.207)) / 0.078) * along
        delta = nodes[i] - nodes[j]
        axis = np.argmax(abs(delta), axis=1)
        q = np.arange(len(i))
        op = coo_matrix(
            (np.tile([1.0, -1], len(i)), (np.repeat(q, 2), np.c_[i, j].ravel())), shape=(len(i), N)
        ).tocsr()
        B = coo_matrix(
            (
                np.repeat(delta[q, axis] * spacing * 0.5, 2),
                (np.repeat(q, 2), (np.c_[i, j] * 3 + axis[:, None]).ravel()),
            ),
            shape=(len(i), 3 * N),
        ).tocsr()
        self.er = (op.T @ diags(seam) @ B).tocsr()
        self.lap = (op.T @ diags(seam) @ op).tocsr()
        wt = (spacing / radius) ** 2 * np.ones(N)
        # Strong anchors along the limb shaft, a compliant cap and crease.
        for j in (17, 49):
            wt += (
                0.032
                * smooth((0.126 - norm(r - rig.points[j])) / 0.087)
                * smooth((abs(r[:, 0]) - 0.187) / 0.087)
            )
        wt *= 1 - 0.999 * smooth((np.abs(r[:, 0]) - 0.074) / 0.074) * smooth(
            (0.475 - abs(r[:, 0])) / 0.145
        ) * smooth((r[:, 2] - 1.01) / 0.132) * smooth((1.575 - r[:, 2]) / 0.225)
        wt *= 1 - 0.9 * smooth((r[:, 2] - 0.980) / 0.105) * smooth((1.205 - r[:, 2]) / 0.066)
        wt += (
            0.5
            * smooth((0.135 - abs(r[:, 0])) / 0.075)
            * smooth((r[:, 2] - 0.965) / 0.101)
            * smooth((1.51 - r[:, 2]) / 0.111)
        )
        shaft = (
            smooth((1.413 - zz) / 0.184)
            * smooth((zz - 0.909) / 0.108)
            * smooth((abs(xx) - 0.209) / 0.061)
        )
        wt += 0.24 * shaft
        wt += (
            0.054
            * smooth((0.209 - abs(xx)) / 0.054)
            * smooth((zz - 1.045) / 0.1)
            * smooth((1.372 - zz) / 0.15)
        )

        from skin76 import edges

        e = edges(faces)
        i, j = np.vstack([e, e[:, ::-1]]).T
        conn = csr_matrix((np.ones(len(i)), (i, j)), shape=(len(rest), len(rest)))
        # Localize larger head turns by the measured collar height and radius.
        edge_len = norm(rest[i] - rest[j])
        graph = csr_matrix((edge_len, (i, j)), shape=conn.shape)
        radius = norm((v - rig.points[11])[:, :2])
        self.twist = smooth((z - 1.49) / 0.064) * smooth((0.181 - radius) / 0.123)
        self.twist = np.maximum(
            self.twist,
            smooth((z - 1.530) / 0.023)
            * smooth((0.132 - abs(x)) / 0.038)
            * smooth((y + 0.135) / 0.035),
        )
        self.twist[self.face] = 1
        ids = np.flatnonzero((z > 1.355) & (z < 1.61) & (radius < 0.28))
        c = conn[ids][:, ids]
        gain = (
            smooth((z - 1.415) / 0.066) * smooth((1.555 - z) / 0.012) * smooth((0.204 - radius) / 0.045)
        )
        gain[self.face] = 0
        self.fairneck = (ids, diags(1 / np.maximum(c.sum(1).A1, 1)) @ c, gain[ids, None])
        self.head[self.face] = 1
        self.repairs = []
        # A screened solve over the material surface bridges the grid split in
        # the axilla. Use short rest edges more strongly than long ones.
        for sign in [1, -1]:
            pos = np.c_[x * sign - 0.21, (y + 0.065) * 0.64, (z - 1.255) * 0.76]
            d = norm(pos)
            gain = smooth((0.163 - d) / 0.064) * smooth((z - 1.058) / 0.10)
            self.repairs.append(self.filter(graph, gain, 0.024))
        zone = (
            smooth((1.555 - z) / 0.01) * smooth((z - 1.425) / 0.066) * smooth((0.185 - radius) / 0.041)
        )
        zone[self.face] = 0
        self.neck = self.filter(graph, zone, 0.012)
        # Two very short edges in the rear neck transition can buckle at
        # intermediate yaw. Transfer the local affine gradient over their
        # neighborhood. The influence ends before the rigid face boundary.
        loc = np.array([-0.076, -0.0833, 1.5469])
        distance = norm((v - loc) * [1, 1, 1.5])
        idx = np.flatnonzero(distance < 0.009)
        basis = np.c_[v[idx] - loc, np.ones(len(idx))]
        if self.face[idx].any():
            raise ValueError("Neck repair overlaps the rigid face")
        self.collar_patch = (idx, basis, np.linalg.pinv(basis), smooth((0.009 - distance[idx]) / 0.005))
        self.bends = []
        for index in [17, 49, 40, 72]:
            r0 = norm(rest - rig.points[index])
            ids = np.flatnonzero(r0 < 0.186)
            self.bends.append((index, ids, smooth((0.186 - r0[ids]) / 0.105)))
        self.fair = []
        for side in [1, -1]:
            r = norm(np.c_[x * side - 0.214, (y + 0.047) * 0.53, (z - 1.255) * 0.84])
            rad = 0.15
            ids = np.where(r < rad)[0]
            amount = smooth((rad - r[ids]) / (rad * 0.45))
            # Preserve the elbow shaft while easing the transition into the axilla.
            amount *= np.maximum(
                smooth((0.255 - abs(x[ids])) / 0.042), smooth((z[ids] - 1.230) / 0.057)
            )
            neighborhood = conn[ids][:, ids]
            neighborhood = diags(1 / np.maximum(neighborhood.sum(1).A1, 1)) @ neighborhood
            self.fair.append((ids, neighborhood, amount[:, None]))
        self.l2 = op.T @ op
        self.e2 = op.T @ B
        # Distal rings must inherit all roll by the cuff.
        self.arm = []
        for j in (14, 46):
            direction = rig.A[j, :, 1]
            u = (self.v - rig.points[j]) @ direction

            own = base[:, j - 2 : j + 23].sum(1)
            self.arm.append((j, own, u))
        # A flexed elbow needs contact compliance on the inner hinge.
        self.flex = splu((op.T @ op + diags(wt - 0.239 * shaft)).tocsc(), permc_spec="MMD_AT_PLUS_A")
        # Stabilize both sides of the layered belt with local affine fits.
        # Long thin triangles around the left boot shaft can shear across
        # each other. Keep their local mapping affine under loaded flexion.
        center = np.array([-0.300, -0.026, 0.320])
        distance = norm((v - center) * [1.2, 1, 0.90])
        idx = np.flatnonzero(distance < 0.11)
        A = np.c_[v[idx] - center, np.ones(len(idx))]
        self.boot = (idx, A, np.linalg.pinv(A), 1 - smooth((distance[idx] - 0.048) / 0.062))
        self.patches = []
        for side in [-1, 1]:
            loc = np.array([side * 0.133, 0.083, 1.053])
            r = norm(v - loc)
            idx = np.where(r < 0.047)[0]
            A = np.c_[v[idx] - loc, np.ones(len(idx))]
            self.patches.append((idx, A, np.linalg.pinv(A), 1 - smooth((r[idx] - 0.012) / 0.035)))
        self.system = splu((self.lap + diags(wt)).tocsc(), permc_spec="MMD_AT_PLUS_A")

    def filter(self, graph, gain, length):
        n = len(gain)
        mask = np.flatnonzero(gain > 1e-6)
        mat = graph[:n, :n].copy()
        mat.data = 1 / (0.002**2 + mat.data**2)
        lap = (diags(mat.sum(1).A1) - mat).tocsr()[mask]
        operator = diags(1 / (gain[mask] * length**2)) + lap[:, mask] * 0.33
        return mask, lap, splu(operator.tocsc())

    def hinge(self, v, xyz, world):
        """Restore bend volume preferentially across the hinge, away from the crease."""
        for j, ids, weight in self.bends:
            parent = j - 3
            before = world[parent, :, 1]
            after = world[j, :, 1]
            rel = np.arccos(np.clip(before @ after, -1, 1))
            start = np.arccos(np.clip(self.rig.A[parent, :, 1] @ self.rig.A[j, :, 1], -1, 1))
            gain = smooth((rel - start) / (2.6 - start))
            if gain < 1e-10:
                continue
            axis = np.cross(before, after)
            axis /= max(norm(axis), 1e-9)
            c = xyz[j]
            delta = v[ids] - c
            v[ids] += gain * weight[:, None] * (0.046 * delta + 0.166 * (delta @ axis)[:, None] * axis)

    def deform(self, xyz, world, *, response=True):
        p = xyz.copy()
        a = world.copy()
        tors = a[7] @ self.rig.A[7].T
        turns = []
        bend = 0
        # Factor axial twist out of large shoulder swings. Reapply about
        # the moving shaft instead of twisting the axilla with the palm.
        for j, own, u in self.arm:
            k = a[j, :, 1]
            b = np.degrees(np.arccos(np.clip(k @ a[j + 3, :, 1], -1, 1)))
            bend = max(bend, smooth((b - 81) / 58))
            turn = (Rotation.from_matrix(a[j].T @ a[j + 2]).as_rotvec()[1]) * 2
            elevation = k @ tors[:, 2]
            extra = turn * smooth((elevation + 0.86) / 0.69)
            if abs(extra) < 1.0e-10:
                continue
            center = p[j].copy()
            sl = slice(j, j + 23)
            R = Rotation.from_rotvec(-extra * k).as_matrix()
            a[sl] = R @ a[sl]
            a[j] = Rotation.from_rotvec(0.5 * extra * k).as_matrix() @ a[j]
            a[j + 1] = Rotation.from_rotvec(0.2 * extra * k).as_matrix() @ a[j + 1]
            p[sl] = (p[sl] - center) @ R.T + center
            turns.append((center, k, extra, own, u))
        v = self.base.deform(p, a)
        target = self.bone.deform(p, a)
        q = Rotation.from_matrix(a @ self.rig.A.transpose(0, 2, 1)).as_quat()
        for i, parent in enumerate(self.rig.parent):
            if parent >= 0 and q[i] @ q[parent] < 0:
                q[i] *= -1
        R = Rotation.from_quat(self.w @ q).as_matrix()
        # Integrate edge rotations with screened anchors to the dual quaternion targets.
        b = self.er @ R.transpose(0, 2, 1).reshape(-1, 3) - self.lap @ target
        grid = target + self.system.solve(b)
        if response and bend > 0:
            grid += self.compliance * bend * (
                target
                + self.flex.solve(self.e2 @ R.transpose(0, 2, 1).reshape(-1, 3) - self.l2 @ target)
                - grid
            )

        h = self.sample @ grid
        v[: self.n] = h + self.pin[:, None] * (v[: self.n] - h)

        rot = a[7] @ self.rig.A[7].T
        ht = (self.v[: self.n] - self.rig.points[7]) @ rot.T + p[7]
        # neck rotation around its moving centre
        rot2 = a[11] @ self.rig.A[11].T
        t = self.head[:, None]
        rel = Rotation.from_matrix(rot2 @ rot.T).as_rotvec()
        blend = smooth((norm(rel) - 0.38) / 0.67)
        t = t + blend * (self.twist[:, None] - t)
        k = rel / (np.linalg.norm(rel) + 1e-22)
        theta = t * np.linalg.norm(rel)
        pi = (self.rig.points[11] - self.rig.points[7]) @ rot.T + p[7]
        u = ht - pi
        v[: self.n] += (
            np.sin(theta) * np.cross(k, u)
            + (1 - np.cos(theta)) * np.cross(k, np.cross(k, u))
            + t * (p[11] - pi)
        )
        v[: self.n] += t * (ht - (self.sample @ grid))
        for center, k, extra, own, u in turns:
            q = v - center
            distance = q @ k
            radius = norm(q - distance[:, None] * k)
            falloff = smooth((distance - 0.06) / 0.21) * smooth((0.245 - radius) / 0.135)
            snap = smooth((u - 0.29) / 0.092) * smooth((own - 0.4) / 0.45)
            theta = (extra * (falloff + (1 - falloff) * snap))[:, None]
            cr = np.cross(k, q)
            theta *= smooth((1.548 - self.v[:, 2]) / 0.079)[:, None]
            v += np.sin(theta) * cr + (1 - np.cos(theta)) * np.cross(k, cr)
        if not response:
            return v
        # Local fold correctives run before the unchanged triangle gate.
        flex = np.degrees(np.arccos(np.clip(world[69, :, 1] @ world[72, :, 1], -1, 1)))
        if flex > 28:
            idx, A, pinv, gain = self.boot
            v[idx] += smooth((flex - 28) / 13) * gain[:, None] * (A @ (pinv @ v[idx]) - v[idx])
        for idx, A, pinv, gain in self.patches:
            v[idx] += gain[:, None] * (A @ (pinv @ v[idx]) - v[idx])
        if norm(rel) > 1e-8:
            ids, op, weights = self.fairneck
            cloth = v[ids]
            gain = weights * 0.63 * smooth((norm(rel) - 0.38) / 0.55)
            for _ in range(16):
                cloth += gain * (op @ cloth - cloth)
            v[ids] = cloth
            ids, L, solver = self.neck
            v[ids] -= 0.33 * smooth((norm(rel) - 0.30) / 0.27) * solver.solve(L @ v[: self.n])
            idx, basis, inv, weights = self.collar_patch
            v[idx] += (
                smooth((norm(rel) - 0.30) / 0.075)
                * weights[:, None]
                * (basis @ (inv @ v[idx]) - v[idx])
            )
        for j, (idx, op, gain), repair in zip([14, 46], self.fair, self.repairs):
            axis = world[j] @ self.rig.A[j].T @ tors.T
            angle = norm(Rotation.from_matrix(axis).as_rotvec())
            strength = smooth((angle - 0.14) / 0.63)
            if strength > 0:
                active = v[idx]
                for _ in range(13):
                    active += 0.65 * strength * gain * (op @ active - active)
                v[idx] = active
                ids, L, solver = repair
                v[ids] -= 0.33 * smooth((angle - 1.02) / 0.64) * solver.solve(L @ v[: self.n])
                sleeve = gain
                rise = smooth((angle - 0.98) / 0.94)
                if rise > 0:
                    # A single spatial narrowing in shoulder coordinates keeps
                    # both sides of the inner sleeve and the fold together.
                    axis = world[j, :, 1]
                    diff = v[: self.n] - xyz[j]
                    station = diff @ axis
                    offset = diff - station[:, None] * axis
                    reach = norm(offset)
                    cut = smooth((station + 0.095) / 0.151) * smooth((0.28 - station) / 0.15)
                    spread = smooth((reach - 0.068) / 0.098) * smooth((0.305 - reach) / 0.11)
                    side = (v[: self.n] - xyz[7]) @ tors[:, 0] * (1 if j == 14 else -1)
                    margin = smooth((side - 0.094) / 0.096) * smooth(
                        (norm(v[: self.n] - xyz[11]) - 0.157) / 0.062
                    )
                    gain = 0.14 * rise * cut * spread * margin
                    gain[self.face] = 0
                    v[: self.n] -= gain[:, None] * offset
                    active = v[idx]
                    for _ in range(6):
                        active += 0.62 * rise * sleeve * (op @ active - active)
                    v[idx] = active
        self.hinge(v, xyz, world)
        return v
