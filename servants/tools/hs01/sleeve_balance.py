"""Finite surface relaxation in a moving upper-arm frame, metres."""
from scipy.ndimage import map_coordinates
import numpy as np
from scipy.sparse import csr_matrix,diags
from scipy.sparse.linalg import splu
from sleeve_transport import section_frame, lift
from skin76 import norm,smooth


class Balance:
    """Redistribute cloth on the two standard periodic sleeve charts.

    Instantiate per arm. Call fit after transport and before the seam
    solve and texture detail transfer. Coordinates and displacements are
    metres. The operator reads only rest and current geometry and the
    chest-relative upper-arm orientation. It has no playback state.
    """
    def __init__(self,arm):
        self.arm = arm
        j = arm.j
        self.base = section_frame(arm.rig,j)
        t = arm.t
        self.theta = 2*np.pi*arm.angle*arm.sign - (.22 if arm.sign==1 else .51)
        self.active = active = (t>.001)&(t<.75)
        # The fixed two-panel chart has 31 internal rings of 88 samples.
        ix = np.flatnonzero((t>0)&(t<1)&(abs(88*arm.angle-np.round(88*arm.angle))<.0001))
        self.grid = ix[np.lexsort((arm.angle[ix]%1,t[ix]))].reshape(31,88)
        # Differential operator on the actual panel triangles in rest space.
        sel = arm.tri[active[arm.tri].any(1)]
        f = arm.v[sel]
        x,y = f[:,1]-f[:,0], f[:,2]-f[:,0]
        z = np.cross(x,y)
        area = norm(z)
        front = x/norm(x)[:,None]
        side = np.cross(z/area[:,None],front)
        ed = np.stack([x,y],axis=1)@np.stack([front,side],axis=2)
        # Damp short cross edges in the triangular hem.
        u,s,v = np.linalg.svd(ed)
        inv = v.transpose(0,2,1)@((1/s.clip(.0013))[:,:,None]*u.transpose(0,2,1))
        grad = np.concatenate([-inv.sum(2,keepdims=True),inv],axis=2)
        g = self.gradient = csr_matrix((grad.ravel(),(np.repeat(np.arange(2*len(sel)),3),
                                          np.repeat(sel,2,axis=0).ravel())),shape=(2*len(sel),len(t)))
        self.adjoint = g.T@diags(np.repeat(.5*area,2))
        K = self.adjoint@g
        self.mass = np.bincount(sel.ravel(),np.repeat(area/6,3),minlength=len(t))
        self.L = K.tocsr()
        self.elastic(.045,.012)

    def elastic(self,length,bend):
        t = self.arm.t
        self.pin = self.mass/(length*(.1+.9*smooth((.75-t)/.175)))**2
        b = self.L.T@diags((bend**2)/self.mass.clip(.00001)*self.active)@self.L
        self.system = self.L+b+diags(self.pin)
        self.solve = splu(self.system[self.active][:,self.active].tocsc()).solve

    def fit(self,p,a,now):
        arm=self.arm
        j=arm.j
        act=lift(arm.rig,j,a)
        if not act:
            return now
        t=arm.t
        basis = a[j]@arm.rig.A[j].T@self.base
        cloth=(now-p[j])@basis
        theta=self.theta
        side=smooth((np.sin(theta-.30)+.42)/1.38)
        # Spread the transport over both banks, with the largest change
        # on the back sleeve as the rising humerus rotates past the ribs.
        gate=smooth((t-.04)/.4)*smooth((.75-t)/.34)
        dy = -.067*act*gate*side
        dt = .054*act*gate*side
        # Preserve the two sides of the axillary groove.
        compress = smooth((np.cos(theta+.60)+.15)/.98)
        dt -= .023*act*compress*smooth((t-.10)/.25)*smooth((.75-t)/.30)*smooth((np.sin(theta+.46)+.65)/.68)
        keep=self.active & (t>.03)
        coords=np.array([32*(t[keep]+dt[keep])-1,88*(arm.angle[keep]+arm.sign*dy[keep])])
        flow=np.stack([map_coordinates(axis,coords,order=3,mode='grid-wrap')
                       for axis in np.moveaxis(cloth[self.grid],2,0)],axis=1)
        init=np.array([32*t[keep]-1,88*arm.angle[keep]])
        refgrid=np.stack([map_coordinates(axis,init,order=3,mode='grid-wrap')
                       for axis in np.moveaxis(cloth[self.grid],2,0)],axis=1)
        after=cloth.copy()
        filter1=smooth((t[keep]-.09)/.14)
        after[keep]+=filter1[:,None]*(flow-refgrid)
        # Support the outer deltoid most during the transition.
        pulse=4*act*(1-act)
        arch = smooth((-np.cos(theta)-.30)/.68)*smooth((t-.13)/.18)*smooth((.57-t)/.24)
        after[:,2]-=(.012*pulse+.004*act)*arch
        target=after
        work=target.copy()
        # Project the two in-plane principal stretches, using a soft
        # differential constraint so the clean cuff stays fixed.
        for _ in range(3):
            deformed=(self.gradient@work).reshape(-1,2,3)
            u,val,v=np.linalg.svd(deformed,full_matrices=False)
            goal = (u*np.clip(val,.88,1.18)[:,None,:])@v
            rhs = self.adjoint@goal.reshape(-1,3)+self.pin[:,None]*target
            work[self.active]+=self.solve((rhs-self.system@work)[self.active])
        out=now.copy()
        medial=smooth((np.cos(theta+.45)+.30)/.58)
        factor=act*smooth((t-.07)/.24)*smooth((.75-t)/.22)
        weight = 1.-medial
        hood=smooth((-np.sin(theta-.28)-.60)/.29)*smooth((.58-t)/.18)
        out[keep]+=((1-hood)[:,None]*((after-cloth)+factor[:,None]*weight[:,None]*.78*(work-after)))[keep]@basis.T
        # Share longitudinal load between the back fold and the sleeve.
        post=smooth((np.sin(theta+.45)-.26)/.64)
        ease=act**2*smooth((t-.04)/.27)*smooth((.58-t)/.30)
        out -= (.011*ease*post)[:,None]*basis[:,1]
        # Keep the convex front wall of the fitted sleeve. Use the
        # unmodified moving surface to locate it on the upper arm.
        front = smooth((cloth[:,0]+.020)/.065)*smooth((cloth[:,1]-.002)/.085)
        return now+(1-front[:,None])*(out-now)
