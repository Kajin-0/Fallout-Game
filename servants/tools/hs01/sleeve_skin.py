"""Local shell gradients on the new quad sleeve. Input joint poses are read-only."""
import numpy as np
from scipy.sparse import csr_matrix,diags
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation
from skin76 import smooth, norm


def influences(v, uv, rig, j):
    """Medial sleeve takes longer to leave the pectoral and dorsal folds."""
    t = uv[:,0]
    d = v-rig.points[j]
    unit = rig.A[j,:,1]
    s = d@unit
    lower = smooth((-d[:,2]-.07)/.13)
    roof = 1-lower
    arm = smooth((t-.09-.21*lower)/(.55+.14*lower))
    girdle = smooth(t/.31)*(.35+.65*roof)
    w = np.zeros((len(v),76))
    w[:,7] = (1-arm)*(1-girdle)
    w[:,j-2] = (1-arm)*girdle*.23
    w[:,j-1] = (1-arm)*girdle*.77
    blend = smooth(s/.27)
    w[:,j] = arm*(1-blend)**2
    w[:,j+1] = arm*2*blend*(1-blend)
    w[:,j+2] = arm*blend**2
    return w


class Sleeve:
    def __init__(self, rig, j, skin, tri, target, mapping):
        self.rig,self.j = rig,j
        self.v = v = skin['v']
        self.tri = tri
        self.t = t = skin['uv'][:,0]
        self.n = len(v)-len(skin['seam'])
        self.weight = influences(v,skin['uv'],rig,j)
        self.mapper = mapping
        self.detail = target-mapping@v
        # Build stencils only from the independent cage. No donor-mesh links.
        q = skin['q']
        h = skin['hem']
        link = np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]],
                               h[:,[0,1]],h[:,[1,2]],h[:,[2,0]]])
        i,k = np.unique(np.sort(link,axis=1),axis=0).T
        i,k = np.r_[i,k],np.r_[k,i]
        edge = v[i]-v[k]
        ell = np.maximum(.003,norm(edge))
        w = (.008/ell)**1.55
        n = len(v)
        g = csr_matrix((w,(i,k)),(n,n))
        L = (diags(g.sum(1).A1)-g).tocsr()
        mass = np.bincount(i,w*ell**2)/4
        self.occ = smooth(t/.20)*smooth((1-t)/.23)
        self.anchor = mass/(.045+.057*self.occ)**2
        self.lap = L[:self.n]
        self.solver = splu((L[:self.n,:self.n]+diags(self.anchor[:self.n])).tocsc())
        self.links = i,k,w,edge
        self.fair = splu((L[:self.n,:self.n]*21.0+diags(mass[:self.n]/.008**2)).tocsc())
        self.sign = 1 if j==14 else -1
        self.angle = skin["uv"][:,1]

    def deform(self, p, a, rim, support=1.):
        rel = a@self.rig.A.transpose(0,2,1)
        j = self.j
        h = rel[7].T@rel[j]
        alpha = Rotation.from_matrix(h).magnitude()
        q = Rotation.from_matrix(rel).as_quat()
        for i, parent in enumerate(self.rig.parent):
            if parent>=0 and q[i]@q[parent]<0:
                q[i]*=-1
        rot = Rotation.from_quat(self.weight@q).as_matrix()
        hub = self.weight@self.rig.points
        pivot = self.weight@p
        pin = pivot+np.einsum('ijk,ik->ij',rot,self.v-hub)
        target = self.v.copy()
        target[self.n:] = rim
        i,k,w,edge = self.links
        delta = np.einsum('ijk,ik->ij',.5*(rot[i]+rot[k]),edge)
        rhs = np.zeros_like(self.v)
        np.add.at(rhs,i,delta*w[:,None])
        rhs += self.anchor[:,None]*pin
        rhs = rhs[:self.n]-self.lap[:,self.n:]@rim
        target[:self.n] = self.solver.solve(rhs)
        # The folded suit has a small-scale relief layer in the local skin frame.
        # Fade excessive relief during bending without changing the neutral.
        factor = smooth(alpha/1.05)
        falloff = self.mapper@self.occ
        fine = Rotation.from_quat(self.mapper@(self.weight@q)).apply(self.detail)
        t = self.t
        sign = self.sign
        tilt = rel[7].T@a[j,:,1]
        front = smooth((tilt[1]+.03)/.78)
        high = smooth((tilt[2]+.45)/.93)
        medial = .5+.5*np.cos(2*np.pi*self.angle)
        pit = smooth((medial-.25)/.52)
        fan = smooth((t-.20)/.47)*smooth((1-t)/.36)
        gate = smooth((alpha-.03)/.8)
        away = rel[7]@np.array([sign,.0,.0])
        # Both banks travel together. Leave room for a rounded outside wall.
        shoulder = (.023+.019*high)*(.68+.32*pit)*fan
        chest = .013*smooth(t/.20)*smooth((.54-t)/.32)*pit
        front *= support
        target += front*(shoulder-chest)[:,None]*away
        fair = 21*self.fair.solve(self.lap@target)
        target[:self.n] -= (support*gate*(.31+.69*pit[:self.n]))[:,None]*fair
        target += (.011*front*fan)[:,None]*a[j,:,1]
        # A differential lateral turn keeps the two sides of the axillary
        # groove from coinciding in forward elevation.
        bank = sign*np.sin(2*np.pi*self.angle)
        roll = smooth((t-.17)/.32)*smooth((.86-t)/.32)*pit
        target += (.012*front*(.16+.84*high)*roll*bank)[:,None]*away
        attached = self.mapper@target+(1-factor*falloff[:,None])*fine
        return target,attached
