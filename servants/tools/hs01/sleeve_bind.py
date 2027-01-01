"""Bilateral surface ownership and graft of 76-way weights onto the HS01 field."""
import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.csgraph import dijkstra
from scipy.sparse.linalg import spsolve
from skin76 import norm, smooth, edges


def area(v, f):
    a, b, c = v[f].transpose(1, 0, 2)
    return norm(np.cross(b-a, c-a)) / 2


def graph(v, faces):
    i, j = edges(faces).T
    d = norm(v[i]-v[j])
    return csr_matrix((np.r_[d, d], (np.r_[i, j], np.r_[j, i])), (len(v), len(v)))


def diffuse(g, values, amount):
    """Geodesic diffusion with fixed endpoints and nonnegative influences."""
    free = np.flatnonzero(amount > 1e-10)
    if not len(free):
        return values.copy()
    m = g.copy()
    m.data = .33 / (m.data**2 + .002**2)
    lap = (diags(m.sum(1).A1)-m).tocsr()[free]
    result = values.copy()
    result[free] -= spsolve((lap[:, free]+diags(1/amount[free]**2)).tocsc(), lap @ values)
    return result


def coordinates(v, f, rig, protected):
    """Solve for a continuous sleeve coordinate from ribs to the elbow."""
    g = graph(v, f)
    for j, sign in [(14, 1), (46, -1)]:
        u = rig.A[j, :, 1]
        size = norm(rig.points[j+3]-rig.points[j])/.30
        rel = (v-rig.points[j])/size
        x = sign * v[:, 0]/size
        z = rel[:, 2]
        station = rel @ u
        radius = norm(rel - station[:, None]*u)
        shaft = (station>.216) & (station<.314) & (radius<.094) & (x>.216)
        chest = ((x<.132) | ((x<.174) & (z<-.204))) & (x>0) & (z>-.48)
        if not shaft.any() or not chest.any():
            raise ValueError("Missing torso or distal arm anchors")
        ds, dt = [dijkstra(g, indices=np.flatnonzero(a), min_only=True)/size
                  for a in (shaft, chest)]
        usable = np.isfinite(ds+dt)
        # Normalized path distances respect folded cloth and gaps.
        frac = np.divide(dt, ds+dt, out=np.zeros(len(v)), where=usable)
        fraction = diffuse(g, frac, .020*usable*(~(shaft | chest)))
        zone = (smooth((x-.067)/.084) * smooth((z+.36)/.122)
                * smooth((.068-z)/.099) * smooth((.319-station)/.105))
        zone[protected | ~usable] = 0.
        yield j, station, fraction, zone


class SurfaceBind:
    """A private instance of the original field, with retuned bind coefficients.

    Supply the unchanged prior skin as the outside boundary. The correction
    interpolates two weight sets evaluated by the same deformation algorithm.
    """
    def __init__(self, prior, protected):
        h = prior.field
        v, f = h.v, h.triangles
        n = h.n
        self.prior = prior
        w = h.bone.w.toarray()
        old = h.sample @ w
        desired = old.copy()
        self.coordinate = np.zeros(len(v))
        self.fade = np.zeros(len(v))
        for j, z, frac, mix in coordinates(v, f, h.rig, protected):
            self.fade += mix
            valid = mix>0
            self.coordinate[valid] = frac[valid]
            a = smooth((frac[:n]-.10)/.83)
            # The roof of the deltoid follows the moving AC frame, while
            # the armpit blends the chest into the free humeral tissue.
            upper = smooth((v[:n, 2]-h.rig.points[j, 2]+.175)/.17)
            support = smooth((frac[:n]-.018)/.4) * upper
            arm = a*(1-.73*upper)
            anchor = np.zeros_like(old)
            blade = (1-arm)*support
            rest = 1-arm-blade
            low = smooth((h.rig.points[j, 2]-v[:n, 2]-.03)/.165)
            anchor[:, 7] = rest*(1-low)
            anchor[:, 6] = rest*low
            anchor[:, j-1] = .80*blade
            anchor[:, j-2] = .20*blade
            t = smooth((z[:n]-.04)/.187)
            anchor[:, j] = arm*(1-t)
            anchor[:, j+1] = arm*t*(1-t)
            anchor[:, j+2] = arm*t*t
            desired += mix[:n, None]*(anchor-old)
        mass = np.bincount(f.ravel(), np.repeat(area(v, f),3), minlength=len(v))[:n]
        # Pull back through the B-spline sampler. Each contributing vertex
        # votes according to its rest area, not local tessellation density.
        adj = h.sample.T @ diags(mass)
        support = adj.sum(1).A1
        adjusted = adj @ (desired-old) / np.maximum(1e-15, support[:, None])
        revised = np.maximum(0, w + .90*adjusted)
        revised /= revised.sum(1)[:, None]
        if self.fade.max() > 1.0000001 or not np.isfinite(revised).all():
            raise ValueError("Incompatible sleeve ownership")
        self.original = old
        self.revised = h.sample @ revised
        h.bone.w = h.w = csr_matrix(revised)

    def deform(self, p, a, clean):
        graft = self.prior.deform(p, a)
        return clean + self.fade[:, None]*(graft-clean)
