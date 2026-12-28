"""Limit local changes in muscle and garment thickness.
Fit four overlapping affine frames per limb. Use the singular values in
these frames (not triangle normals) to detect excessive deformation.
A screened surface solve feathers the displacement towards rigid parts.
All tests on enclosed volume are separate and do not feed the solver.
"""
from cloth22 import *
class Section:
    def __init__(self,q,j,width=.87):
        rest=np.linalg.inv(q.bind)[:,:3,3]
        arm=j<12
        self.j=j
        u=unit(rest[j+1]-rest[j]);length=mag(rest[j+1]-rest[j])
        axis=(q.v-rest[j])@u/length
        rad=mag(q.v-rest[j]-axis[:,None]*(rest[j+1]-rest[j]))
        limb=q.w[:,j]+q.w[:,j+1]
        near=ramp(limb,.05,.91)*ramp(rad/q.scale,.165 if arm else .201,.116 if arm else .139)
        span=ramp(axis,.21 if arm else .02,.66 if arm else .31)*ramp(axis,1.51 if arm else 1.32,.97 if arm else .78)
        fade=getattr(q,'edge_falloff',1.)
        power=near*span*fade
        power*=q.garment.free
        i=self.i=np.flatnonzero(power>1.e-5)
        axis=axis[i];self.loc=axis;self.power=power[i,None]
        self.v=q.v[i].astype('d')
        self.data=[]
        for at in ([.54,.795,1.08,1.3] if arm else [.21,.485,.73,.98]):
            taper=np.exp(-.5*((axis-at)/(.133*width))**2)
            ring=taper*near[i]
            weights=ring/ring.sum()
            offset=self.v-weights@self.v
            basis=(offset.T*weights)
            P=np.linalg.solve(basis@offset,basis)
            self.data.append([P,offset,taper])
        total=sum(u[-1]for u in self.data)
        for row in self.data:row[-1]=(row[-1]/total)[:,None]*self.power
    def apply(self,v,amount=.70,minimum=.885,maximum=1.16):
        a=v[self.i];y=np.zeros_like(a)
        for P,offset,w in self.data:
            A=P@a
            U,D,V=np.linalg.svd(A)
            if np.linalg.det(A)<0:U[:,-1]*=-1;D[-1]*=-1
            gain=np.clip(D,minimum,maximum)
            # Limit just the gradient excess. Preserve material details
            # in the neighbourhood and use a soft radial transition.
            T=(U@(np.diag(gain-D)))@V
            y+=(offset@T)*w
        v[self.i]+=amount*y
def upper(q,j):
    f=q.d[1].T@unit(q.p[j+1]-q.p[j])
    if q.name=='Vault':
        # The jersey already opens at the top of the overhead reach.
        return 1.-ramp(f[2],.48,.74)
    if q.name=='Metal':
        # Do not grow into the corner between the spike cuff and
        # the guard. Its clearance differs on the two sides.
        inner=f[0]*(-1 if j==5 else 1)
        fold=angle(q.p[j+1]-q.p[j],q.p[j+2]-q.p[j+1])
        amount=(1.-ramp(inner,-.11,.11))*(1.-ramp(f[2],-.48,-.68)*ramp(fold,60.,81.))
        if j==5:return amount+.58*(1.-amount)
        # The point of the elbow presses into the cuff on the
        # way down. Let the fabric slide under the rim during the roll.
        twist=np.degrees(Rot.from_matrix(q.d[j].T@q.d[j+1]).as_rotvec()[1])
        return (amount+.06*ramp(f[2],-.53,-.80))*(1.-ramp(twist,87.,110.))
    if q.name=='Jacket':
        # Raised sleeve and short bare sleeve have different compression.
        broad=1.+.16*ramp(f[2],-.17,.54)
        if j==9:broad+=.40*ramp(f[2],.17,.49)*ramp(f[1],.73,.38)
        return broad
    return 1.

def thigh(q,j,part,v,start,pressure):
    # At a crouch the pelvis and calf close over the quadriceps.
    # Feed compressed material towards the outside of the leg.
    u=unit(q.p[j+1]-q.p[j]);w=unit(q.p[j+2]-q.p[j+1])
    side=1 if j==12 else -1
    i=part.i
    bend=angle(u,w)
    axis=unit(np.cross(u,w))
    out=-side*axis
    dv=v[i]-start[i]
    x=dv@out
    lateral=(np.where(x<0,x*.4,x*1.8))[:,None]*out
    fade=ramp(part.loc,.17,.392)*ramp(part.loc,.97,.705)
    # Suppress at full extension and near a splayed kick. Choose
    # the same anatomical side even if the knee turns past 90 degrees.
    fade*=ramp(bend,4.,19.)*ramp(-axis@q.d[0,:,0],-.07,.26)
    # Avoid pushing a loaded thigh into a nearby palm.
    wrist=(q.p[7 if j==12 else 11]-q.p[j])/q.scale
    radial=mag(wrist-u*np.clip(wrist@u,0.,q.L[j]/q.scale))
    fade*=ramp(radial,.213,.268)
    v[i]=start[i]+fade[:,None]*mix(dv,lateral,.983)
    lean=angle(u,-q.d[0,:,2])
    gain=ramp(lean,38.,93.)*ramp(bend,53.,100.)
    if gain>0.:
        out=unit(out+.30*side*q.d[0,:,0])
        delta=(start[i]-q.p[j])@out
        du=pressure*gain*part.power[:,0]*fade*delta*ramp(delta,-.03,.057)
        v[i]+=out*du[:,None]

def adapt(q,v):
    if not hasattr(q,'softbands'):
        q.softbands={j:Section(q,j)for j in (5,9,12,16)}
    m=q.garment
    start=v.copy()
    for j,part in q.softbands.items():
        if j<12:
            part.apply(v,1.025,.936,1.116)
            f=upper(q,j)*ramp(part.loc,.398,.69)
            # Unload where the elbow presses on the floor, is trapped
            # behind a folded grip or tucks inside the edge of a guard.
            forward=q.d[1].T@unit(q.p[j+1]-q.p[j])
            f*=ramp(q.p[j+1,2]/q.scale,.051,.117)
            bend=angle(q.p[j+1]-q.p[j],q.p[j+2]-q.p[j+1])
            f*=1.-ramp(bend,97.,124.)*ramp(forward[1],-.21,-.49)
            if q.name=='Metal':
                f*=1.-ramp(forward[0]*(1 if j==9 else -1),.032,.226)
            v[part.i]=mix(start[part.i],v[part.i],f[:,None])
        else:
            part.apply(v,.38,.92,1.138)
            thigh(q,j,part,v,start,.086 if q.name=='Vault' else .34)
    ids=m.ids
    v[ids]=start[ids]+m.loft(m.anchor*(v[ids]-start[ids]))
