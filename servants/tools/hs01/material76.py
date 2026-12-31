"""Shoulder skin on the surface graph of a fitted humanoid.

The precomputed system integrates material edge directions on the original
triangle sheet. A crease does not join two points just because they are
nearby in space. All lengths are in metres. No per-frame history or contacts.
"""
import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.csgraph import dijkstra
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation
from skin76 import norm, smooth, edges
from kinematics import unit


def surface_distance(v, links, sources):
    """Undirected shortest distance to a set of material samples."""
    i, j = links.T
    graph = csr_matrix((norm(v[i]-v[j]), (i, j)), (len(v), len(v)))
    return dijkstra(graph, directed=False, indices=np.flatnonzero(sources), min_only=True)


def gradients(rest, links, active, anchor):
    """Sparse reconstruction maps for edge rotations and Dirichlet borders."""
    n = len(rest)
    i, j = links[active[links].any(1)].T
    edge = rest[i] - rest[j]
    w = (0.008 / norm(edge).clip(0.0035, 0.022))**1.4
    row = np.arange(len(i))
    diff = csr_matrix((np.tile([1., -1.], len(i)), (np.repeat(row, 2),
                        np.column_stack([i, j]).ravel())), (len(i), n))
    mean = diff.copy()
    mean.data[:] = 0.5
    lap = diff.T @ diags(w) @ diff
    solve = splu((lap[active][:, active] + diags(anchor[active])).tocsc())
    edgeop = diff.T.tocsr()[active] @ diags(w)
    project = tuple((edgeop @ diags(edge[:, k]) @ mean).tocsr() for k in range(3))
    return solve, lap.tocsr()[active], project


class Shoulder:
    def __init__(self, rig, v, links, j, protect):
        self.j = j
        self.v = v
        self.rig = rig
        sign = np.sign(rig.points[j, 0])
        socket = rig.points[j]
        scale = norm(rig.points[j+3] - socket) / 0.300
        axis = unit(rig.points[j+3] - socket)
        pos = (v - socket) / scale
        station = pos @ axis
        radial = norm(pos - station[:, None] * axis)
        x = sign * v[:, 0] / scale
        y = pos[:, 1]
        z = pos[:, 2]
        shaft = (station > .197) & (station < .303) & (radial < .109) & (x > .216)
        ribs = ((x < .117) | ((x < .165) & (z < -.20))) & (x > 0)
        arm = surface_distance(v, links, shaft)/scale
        trunk = surface_distance(v, links, ribs)/scale
        bridge = np.subtract(trunk, arm, out=np.full(len(v), -1.), where=np.isfinite(arm+trunk))
        # The shortest path over the folded underside is much shorter than
        # over the deltoid. The cap receives more of the moving girdle.
        reach = smooth((bridge+.176)/.274)
        crest = smooth((z+.135)/.144)
        arm_share = reach * (1-.78*crest)
        arm_share = np.maximum(arm_share, smooth((.165-arm)/.113)*smooth((station-.036)/.105))
        scap_share = (1-arm_share)*smooth((x-.041)/.164)*smooth((z+.307)/.22)
        back = smooth((.044-y)/.165)
        blade = scap_share*back*smooth((.283-x)/.105)
        girdle = scap_share-blade
        self.weights = np.stack((1-arm_share-scap_share, blade, girdle, arm_share), -1)
        self.twist = smooth((station-.074)/.14)
        # Pin collar edge, lower trunk and distal sleeve. The inner sleeve
        # must remain free to unfold in its own chart of the surface.
        margin = smooth((x-.047)/.063)*smooth((z+.409)/.146)*smooth((.103-z)/.062)
        margin *= smooth((.327-station)/.105)
        margin[protect] = 0
        margin[trunk+arm == np.inf] = 0
        self.active = margin > .0001
        self.ids = np.flatnonzero(self.active)
        self.guide = smooth((x-.06)/.12)*smooth((z+.33)/.15)*smooth((.09-z)/.066)
        self.stroke = 1-smooth((station-.185)/.116)
        anchor = .00055 + .025*smooth((.135-x)/.084)
        anchor += .027*smooth((station-.078)/.092)*smooth((.126-arm)/.083)
        anchor += .009*crest*reach
        anchor += .25*(1-margin)**3
        # Keep the fitted cap as a low frequency shape guide. Directly
        # anchoring the free shoulder to rigid blended pivots buckles
        # the sleeve in protraction.
        anchor += .006
        self.pin = anchor[self.active, None]
        self.soft = smooth((.163-arm)/.106)*smooth((station-.036)/.152)
        # One-ring material covariance. A small rotation prior resolves
        # normal ambiguity near flat fabric and almost closed folds.
        i, h = links[self.active[links].any(1)].T
        e = v[i] - v[h]
        weight = (0.008 / norm(e).clip(.0035, .022))**1.4
        rows = np.r_[i, h]
        cols = np.r_[h, i]
        dw = np.vstack([e, -e]) * np.tile(weight, 2)[:, None]
        n = len(v)
        self.cov = [csr_matrix((dw[:, k], (rows, cols)), (n, n))[self.active] for k in range(3)]
        self.tot = np.stack([np.asarray(c.sum(1)).ravel() for c in self.cov], -1)
        self.mass = np.bincount(rows, np.tile(weight * norm(e)**2, 2), minlength=n)[self.active]
        self.solver, self.lap, self.project = gradients(v, links, self.active, anchor)

    def deform(self, base, p, a, info):
        j, rig = self.j, self.rig
        w = a @ rig.A.transpose(0, 2, 1)
        torso = w[7]
        rel = Rotation.from_matrix(torso.T @ w[j]).magnitude()
        activity = smooth(rel/.45)
        if activity < 1e-10:
            return
        # Separate the blade material landmark from the AC articulation.
        rb = torso @ info["bladeRotation"]
        home, cur = info["bladeHome"], info["blade"]
        center = p[7] + torso @ (cur-rig.points[7])
        rotations = np.stack([torso, rb, w[j-1], w[j], w[j+2]])
        q = Rotation.from_matrix(rotations).as_quat()
        for k in range(1, len(q)):
            if q[k-1] @ q[k] < 0:
                q[k] *= -1
        coeff = np.column_stack([self.weights[:, :3],
                                 self.weights[:, 3]*(1-self.twist),
                                 self.weights[:, 3]*self.twist])
        blended = Rotation.from_quat(coeff @ q).as_matrix()
        # Screen the integrated field with posed segment centres. Blend
        # the pivot and use a unit rotation on its material offset.
        roots = np.stack([rig.points[7], home, rig.points[j], rig.points[j], rig.points[j]])
        moved = np.stack([p[7], center, p[j], p[j], p[j]])
        goal = coeff @ moved + np.einsum('ijk,ik->ij', blended, self.v-coeff @ roots)
        # Transport the free sleeve by shaft twist about its own center.
        # Keep the arm pivot during swing rather than moving it to the spine.
        rigid = p[j] + np.einsum('ijk,ik->ij', blended, self.v - rig.points[j])
        goal += self.soft[:, None]*(rigid-goal)
        mix = .30*self.guide*self.stroke
        goal = base + mix[:, None]*(goal-base)
        rhs = sum(m @ blended[:, :, k] for k, m in enumerate(self.project))
        ids = self.ids
        delta = self.solver.solve(rhs-self.lap @ base + self.pin*(goal[ids]-base[ids]))
        v = base.copy()
        v[ids] += delta
        prior = blended[ids] * (.085*self.mass)[:, None, None]
        for _ in range(4):
            cross = v[ids, :, None]*self.tot[:, None, :] - np.stack([c @ v for c in self.cov], -1)
            u, _, vh = np.linalg.svd(cross+prior)
            rot = u @ vh
            bad = np.linalg.det(rot) < 0
            u[bad, :, 2] *= -1
            blended[ids] = u @ vh
            rhs = sum(m @ blended[:, :, k] for k, m in enumerate(self.project))
            v[ids] += self.solver.solve(rhs - self.lap @ v + self.pin*(goal[ids]-v[ids]))
        # Small correction budget relative to humeral length. Limit
        # recapture of the inner wall as the shaft swings in front of
        # the chest. Continuous in angle and independent of a camera.
        displacement = v[ids] - base[ids]
        forward = np.dot(a[j, :, 1], torso[:, 1])
        protraction = smooth((forward - .17) / .58)
        radius = norm(rig.points[j+3]-rig.points[j]) * (.17 - .08*protraction)
        limit = np.sqrt(1 + (norm(displacement)/radius)**2)
        gain = (.93-.38*protraction)*activity
        base[ids] += gain * displacement / limit[:, None]


class MaterialSkin:
    """Reuses the fitted 76-transform skin outside the two moving patches."""
    def __init__(self, prior, protected=()):
        self.prior = prior
        field = prior.field
        protect = np.ones(len(field.v), bool)
        protect[:field.n] = field.face
        protect[np.asarray(protected, int)] = True
        links = edges(field.triangles)
        self.patches = [Shoulder(field.rig, field.v, links, j, protect) for j in (14, 46)]

    def deform(self, p, a, guides, base=None):
        v = self.prior.deform(p, a) if base is None else base.copy()
        for patch, side in zip(self.patches, ("R", "L")):
            patch.deform(v, p, a, guides[side])
        return v
