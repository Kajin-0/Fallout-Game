"""Read-only comparison on a common material surface. Distances in metres."""
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.sparse import csr_matrix
from skin76 import mul, norm


def unit(v):
    n = norm(v)
    if n < 1.e-10:
        raise ValueError("degenerate segment")
    return v / n


def frame(upper, middle, lower, positive_hinge):
    """Material plane axes. Use the calibrated negative X axis in extension."""
    u, v = unit(middle-upper), unit(lower-middle)
    lateral = np.cross(u, v)
    if norm(lateral) < 1.e-8:
        lateral = u*(positive_hinge @ u)-positive_hinge
    x, z = unit(lateral), unit(u+v)
    return np.column_stack((x, unit(np.cross(z, x)), z))


class Comparison:
    """Direct skin models with the same bind, weights and rigid transforms.

    The fixed hybrid is the pointwise midpoint of the two deformed positions.
    The most influential transform at each vertex selects the quaternion
    hemisphere. Both real and dual components receive the same sign.
    """
    def __init__(self, rest, pivots, weights):
        self.rest = rest.copy()
        self.pivots = pivots.copy()
        self.w = w = csr_matrix(weights, dtype=float, copy=True)
        w.sum_duplicates()
        w.eliminate_zeros()
        mass = w.sum(1).A1
        if (w.shape != (len(rest), len(pivots)) or not np.isfinite(w.data).all()
                or np.any(w.data < 0.) or np.max(abs(mass-1)) > 1.e-5):
            raise ValueError("invalid influences")
        self.w = w.multiply((1/mass)[:, None]).tocsr()
        self.ref = self.w.argmax(axis=1).A1
        self.vertex = np.repeat(np.arange(len(rest)), np.diff(self.w.indptr))

    def apply(self, xyz, turns, signs=None):
        t = xyz - np.einsum('bij,bj->bi', turns, self.pivots)
        w = self.w
        m = (w @ turns.reshape(-1, 9)).reshape(-1, 3, 3)
        linear = np.einsum('nij,nj->ni', m, self.rest) + w @ t
        q = Rotation.from_matrix(turns).as_quat()
        if signs is not None:
            q *= np.asarray(signs)[:, None]
        dual = .5*mul(np.column_stack((t, np.zeros(len(t)))), q)
        dot = np.einsum('ij,ij->i', q[w.indices], q[self.ref[self.vertex]])
        signed = w.copy()
        signed.data[dot < 0] *= -1
        values = signed @ np.hstack((q, dual))
        size = norm(values[:, :4])
        if size.min() < 1.e-8:
            raise ValueError("degenerate dual quaternion")
        values /= size[:, None]
        a, b = values[:, :4], values[:, 4:]
        b -= a*np.sum(a*b, axis=1)[:, None]
        trans = 2*mul(b, a*[-1., -1., -1., 1.])[:, :3]
        rigid = Rotation.from_quat(a).apply(self.rest)+trans
        return linear, rigid, (linear+rigid)*.5
