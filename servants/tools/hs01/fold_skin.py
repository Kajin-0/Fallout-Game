"""Area-weighted interpolation of moving skin samples over a welded sleeve.

A surface sample represents its original combination of the articulated
field and garment shapes. The bind solve is frozen. It cannot depend on
view, time, contacts or exercise number.
"""
import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation
from skin76 import smooth, norm
from sleeve_bind import area


class SleeveSamples:
    def __init__(self, rig, transfer, surface, triangles, coordinate, guard, control_weights):
        self.rig, self.transfer = rig, transfer
        self.v = v = surface
        coord = transfer @ coordinate
        # The crease lies below the cap on the medial side of the sleeve.
        x, y, z = v.T
        self.sides = []
        fade = np.zeros(len(v))
        for j, sign in [(14,1), (46,-1)]:
            u = v - rig.points[j]
            s = sign*x
            band = smooth((s-.071)/.068)*smooth((.369-s)/.09)
            band *= smooth((u[:,2]+.343)/.103)*smooth((.027-u[:,2])/.116)
            protected = (transfer @ guard.astype(float))>0
            band[protected] = 0
            self.sides.append((j,band))
            fade += band
        # Keep dense seam samples from dominating the broad fabric panels.
        mass = np.bincount(triangles.ravel(), np.repeat(area(v,triangles)/3,3), minlength=len(v))
        i,j,k = triangles.T
        i,j,k = np.r_[i,j,k],np.r_[j,k,i],np.r_[k,i,j]
        a,b = v[i]-v[k],v[j]-v[k]
        cot = (a*b).sum(1)/np.maximum(norm(np.cross(a,b)),1.e-15)
        matrix = csr_matrix((.5*cot,(i,j)),(len(v),len(v)))
        matrix += matrix.T
        # Nonnegative coefficients give a convex stencil across skinny
        # child triangles. Both endpoints are always on the same chart.
        matrix.data = np.maximum(matrix.data, .002)
        lap = diags(matrix.sum(1).A1) - matrix
        length = fade*(.013+.020*smooth((coord-.035)/.26)*smooth((1-coord)/.265))
        active = length>.00008
        self.ids = np.flatnonzero(active)
        self.lap = lap.tocsr()[active]
        self.solve = splu((self.lap[:,active]+diags(mass[active]/length[active]**2)).tocsc())
        self.detail = self.solve.solve(self.lap @ v)
        self.weights = transfer @ control_weights
        self.weights[active] -= self.solve.solve(self.lap @ self.weights)
        if self.weights.min() < -1.e-7 or not np.allclose(self.weights.sum(1),1):
            raise ValueError("Unexpected negative or unnormalized bind")
        self.w = csr_matrix(self.weights[active])
        self.mixture = fade*.25

    def deform(self, p, axes, clean, reweighted):
        w = axes @ self.rig.A.transpose(0,2,1)
        q = Rotation.from_matrix(w).as_quat()
        for i, parent in enumerate(self.rig.parent):
            if parent>=0 and q[i]@q[parent]<0:
                q[i] *= -1
        detail = Rotation.from_quat(self.w @ q).apply(self.detail)
        v = self.transfer @ clean
        v += self.mixture[:, None]*(self.transfer @ (reweighted-clean))
        # The small material relief stored at bind is ironed out by
        # shoulder swing. Keep it for pure rigid motion.
        t = np.zeros(len(self.ids))
        for j, band in self.sides:
            angle = Rotation.from_matrix(w[7].T @ w[j]).magnitude()
            t += (band[self.ids]>0) * smooth(angle/.77)
        offset = self.solve.solve(self.lap @ v)
        v[self.ids] += (1-t[:,None])*detail - offset
        return v


class FoldRelief:
    """Transport the two banks of the fold separately as the arm rises."""
    def __init__(self, rig, v, guard):
        self.rig = rig
        self.shapes = []
        for j, sign in [(14,1), (46,-1)]:
            x, y, z = (v-rig.points[j]).T
            # Rear sleeve moves out, down and back. The pectoral side
            # opens forward towards the chest above the returning fold.
            u = sign*x
            envelope = (smooth((u+.124)/.087)*smooth((.079-u)/.072)
                        * smooth((z+.285)/.077)*smooth((.009-z)/.109))
            front = smooth((y-.008)/.066)
            rear = smooth((.004-y)/.059)
            envelope[guard] = 0
            offset = envelope * (.011*front - .014*rear)
            self.shapes.append((j, offset[:, None]*[-.51*sign, .68, .52]))

    def deform(self, axes, v):
        rib = axes[7] @ self.rig.A[7].T
        out = v.copy()
        for j, delta in self.shapes:
            x, y, z = rib.T @ axes[j, :, 1]
            swing = np.arccos(np.clip(-z, -1, 1))
            forward = swing*y / max(np.hypot(x,y), 1e-8)
            weight = smooth((np.rad2deg(forward)-33)/84)
            out += weight * (delta @ rib.T)
        return out
