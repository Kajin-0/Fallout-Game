"""Chest-relative, bilateral material support on a welded annular upper sleeve."""
import numpy as np
from skin76 import norm, smooth


def section_frame(rig, j):
    """Anterior, shaft, medial columns. Positive anterior uses standing +Y."""
    shaft = rig.A[j, :, 1]
    front = np.array([0., 1., 0.])
    front -= shaft * (front @ shaft)
    front /= norm(front)
    inward = np.cross(front, shaft) * np.sign(rig.points[j, 0])
    return np.stack([front, shaft, inward], axis=1)


def lift(rig, j, a):
    """Elevation measured from the ribcage with an azimuthal taper."""
    x,y,z = rig.A[7] @ a[7].T @ a[j,:,1]
    vertical = np.arccos(np.clip(-z,-1,1))
    forward = vertical * y / max(np.hypot(x,y), 1.e-8)
    return smooth((forward-.14)/1.4)


def distal(rig, j, rest, now, p, a):
    """Align the outer seam and taper its motion before the elbow hinge."""
    rel = rest - rig.points[j]
    length = rel @ rig.A[j,:,1]
    width = norm(rel - length[:,None]*rig.A[j,:,1])
    active = (length>=.2399) & (length<.297) & (width<.1)
    v = rel[active]
    target = p[j] + v @ rig.A[j+2] @ a[j+2].T
    alpha = lift(rig,j,a)*smooth((.297-length[active])/.051)
    now[active] += alpha[:,None]*(target-now[active])


def transport(arm, p, a, cage):
    rig,j = arm.rig,arm.j
    strength = lift(rig,j,a)
    if strength == 0:
        return cage
    t = arm.t
    basis = section_frame(rig,j)
    frame = a[j] @ rig.A[j].T @ basis
    local = (cage-p[j]) @ frame
    rest = (arm.v-rig.points[j]) @ basis
    # Turn the inside fold around the humerus. Chart direction mirrors
    # across the body, and the front and back have different exit lengths.
    theta = 2*np.pi*arm.angle*arm.sign
    theta += (-.22 if arm.sign == 1 else -.51)
    root = smooth((.8-t)/.57)
    vertical = smooth(((rig.A[7] @ a[7].T @ a[j,:,1])[2]+.92)/1.32)
    phi = theta + (1.39+.31*vertical)*root
    inner = np.cos(phi)
    front = -np.sin(phi)
    wide = smooth((.96-t)/.30)
    f = -.002 - .017*root + (.070+.018*wide)*front
    m = .009 - .024*root + (.068+.012*wide)*inner
    s = .240*t - .049*root + (.012*front+.065*inner)*root + .011*wide
    guide = np.stack([f,s,m],axis=1)
    twisted = rest @ basis.T @ rig.A[j+2] @ a[j+2].T @ frame
    weight = smooth((t-.69)/.33)
    guide += weight[:,None]*(twisted-guide)
    # Follow the arm rather than the shoulder skin once clear of the pit.
    delta = smooth((t-.03)/.42)[:,None]*(guide-local)
    target = cage + strength*delta @ frame.T
    crown = smooth((-np.cos(theta)+.08)/.91)*smooth((t-.09)/.20)*smooth((.55-t)/.29)
    target += strength*crown[:,None]*np.array([.019,-.008,-.007])@frame.T
    fair = 21*arm.fair.solve(arm.lap@target)
    target[:arm.n] -= strength*fair*smooth((t[:arm.n]-.02)/.14)[:,None]*.36
    fitted = fair_neck(arm, target)
    roll = np.sin(theta+1.35)
    bank = roll*smooth((t-.025)/.18)*smooth((.53-t)/.33)
    return target + strength*(.68*(fitted-target)-.012*bank[:,None]*frame[:,2])

def fair_neck(arm, mesh):
    from scipy.sparse import csr_matrix,diags
    from scipy.sparse.linalg import splu
    if not hasattr(arm,'liner'):
        i,k,_,_=arm.links
        dv = arm.t[i]-arm.t[k]
        dw = (arm.angle[i]-arm.angle[k]+.5)%1-.5
        dist = np.hypot(dv,1.5*dw)
        weights = .030/np.maximum(dist,.008)
        op = csr_matrix((weights,(i,k)),shape=(len(mesh),len(mesh)))
        lap = diags(op.sum(1).A1)-op
        anchors = .008 + 1.*smooth((arm.t-.31)/.2)
        free = (arm.t<.52)&(arm.t>.025)
        arm.liner = free,lap[free],splu((lap[free][:,free]+diags(anchors[free])).tocsc())
    mask,lap,factor = arm.liner
    solved = mesh.copy()
    solved[mask] -= factor.solve(lap@mesh)
    return solved


class Seam:
    """Diffuse sharp curvature across the actual cage/exterior weld.

    The cuff of the panel and its adjoining support share the same vertices.
    Build the stencil once in material space. Nothing reaches the elbow hinge.
    """
    def __init__(self, rig, j, rest, triangles):
        from scipy.sparse import csr_matrix, diags
        from scipy.sparse.linalg import splu
        self.rig, self.j = rig, j
        rel = rest - rig.points[j]
        s = rel @ rig.A[j,:,1]
        d = norm(rel-s[:,None]*rig.A[j,:,1])
        w = smooth((s-.199)/.034)*smooth((.296-s)/.039)
        # Use only the connected upper sleeve, well outside the torso.
        self.ids = ids = np.flatnonzero((w>.002) & (d<.101))
        f = triangles[np.isin(triangles,ids).any(axis=1)]
        i,k,h = f.T
        i,k,h = np.r_[i,k,h], np.r_[k,h,i], np.r_[h,i,k]
        a,b = rest[i]-rest[h], rest[k]-rest[h]
        area2 = norm(np.cross(a,b)).clip(1.e-12)
        weight = .5*(a*b).sum(1)/area2
        op = csr_matrix((weight,(i,k)),shape=(len(s),)*2)
        op += op.T
        op.data = op.data.clip(.002)
        lap = (diags(op.sum(1).A1)-op).tocsr()[ids]
        self.lap = lap
        mass = np.bincount(h, area2/6,minlength=len(s))[ids]
        self.factor = splu((lap[:,ids]+diags(mass/(w[ids]*.013)**2)).tocsc())

    def apply(self, cloth, a):
        strength = lift(self.rig,self.j,a)
        if strength:
            cloth[self.ids] -= strength*self.factor.solve(self.lap @ cloth)
