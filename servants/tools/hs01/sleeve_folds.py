"""Distribute sleeve and side seam material across a moving axilla."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from skin76 import norm, smooth
from sleeve_transport import lift


def shoulder_border(arm, shell, guard):
    """Broaden the posterior skin blend in the sleeve material chart."""
    theta=2*np.pi*arm.angle*arm.sign-(.22 if arm.sign==1 else .51)
    t=shell@arm.t
    bank=smooth(((shell@np.cos(theta-2.2))-.67)/.26)
    return guard+bank[:,None]*(smooth((t-.065)/.235)[:,None]-guard)


class Fold:
    """One arm of the welded 31 by 88 sleeve layout, after the seam solve.

    The chart contains extra line samples on the chest side of some
    rings. Evaluate the same continuous surface at those points too.
    The pose controls both the smoothing and how much side fabric
    feeds the axilla. No memory of the previous pose is needed.
    """
    def __init__(self,rest,arm,offset,exterior,lock):
        self.arm=arm
        self.offset=offset
        self.t=arm.t[:arm.n]
        self.angle=2*np.pi*arm.angle[:arm.n]*arm.sign-(.22 if arm.sign==1 else .51)
        ix=np.flatnonzero((arm.t>0)&(arm.t<1)&(abs(88*arm.angle-np.round(88*arm.angle))<.0001))
        self.grid=ix[np.lexsort((arm.angle[ix]%1,arm.t[ix]))].reshape(31,88)+offset
        x,_,z=rest.T
        sx=arm.sign*x
        self.side=smooth((z-1.094)/.173)*smooth((1.485-z)/.135)*smooth((.225-sx)/.029)
        self.side[:exterior][lock]=0
        self.side[exterior:]=0
        self.side[:exterior]*=smooth((sx[:exterior]-.083)/.049)
        # Use the same falloff at the two sides of the welded boundary.
        mask=slice(offset,offset+arm.n)
        hem=smooth((1.485-z[mask])/.135)*smooth((.225-sx[mask])/.029)*smooth((z[mask]-1.094)/.173)
        center=smooth((self.t-.016)/.22)
        shaft=smooth((.685-self.t)/.28)*smooth((np.cos(self.angle+.23)+.36)/.74)
        self.side[mask]=hem*(1-center)+center*shaft
        # Stay off the central back. Measure the available side cloth in
        # bind space so reaching cannot pull the back lettering upward.
        posterior=smooth((-rest[:,1]-.073)/.059)
        self.side*=1-posterior*smooth((.204-sx)/.05)
        self.owned=np.flatnonzero(self.side>0)

    def apply(self,now,p,a):
        j=self.arm.j
        k=lift(self.arm.rig,j,a)
        if not k:
            return
        chest=a[7]@self.arm.rig.A[7].T
        rising = a[j,:,1]
        d=chest[:,2]+.62*rising
        d/=norm(d)
        ids=self.owned

        idx=self.grid
        tex=now[idx]
        t=self.t
        theta=self.angle
        rate=smooth((np.cos(theta+.55)+.57)/.54)*smooth((.585-t)/.174)*smooth((t-.025)/.11)
        # Fair the folded geometry in its material coordinates before
        # transferring the original surface detail. Only azimuth wraps.
        fair=gaussian_filter(tex,(1.4,1.7,0),mode=('nearest','wrap','nearest'))
        coords=np.stack([32*t-1,88*self.arm.angle[:self.arm.n]])
        # Slopes taper to zero on both longitudinal boundaries.
        goal=np.column_stack([map_coordinates(c,coords,order=3,mode='grid-wrap')
                              for c in fair.transpose(2,0,1)])
        panel=now[self.offset:self.offset+self.arm.n]
        panel+=k*rate[:,None]*(goal-panel)

        loc=now[ids]-p[j]
        s=loc@d
        across=(now[ids]-p[7])@chest[:,0]*self.arm.sign
        extent=smooth((across-.116)/.055)*smooth((.264-across)/.06)
        # Limit the draw near the chest markings, and gradually reverse
        # it nearer the free end of the medial panel.
        y=loc@chest[:,1]
        reserve=smooth((y+.152)/.140)
        load=.053*smooth((.088-s)/.275)-.011*smooth((s+.052)/.124)
        amount=k**2*load*extent*reserve*self.side[ids]
        now[ids]+=amount[:,None]*d
