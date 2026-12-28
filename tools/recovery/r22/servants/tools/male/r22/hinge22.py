"""Reinforce a yielding sleeve at the elbow crease.
Measure the actual posed section through a joint. Estimate the signed
distance from the pivot to its supporting lines. Spread an outward
reaction over the flexible patch if the joint is close to breaking
the section. The cuff, wrist and shoulder plates stay constrained.
"""
from cloth22 import *

class Hinge:
    def __init__(self,q,j,m):
        self.j=j
        w=q.input_weights[:,j]+q.input_weights[:,j+1]
        f=q.faces
        w0=q.w[:,j]+q.w[:,j+1]
        r=np.linalg.inv(q.bind)[:,:3,3]
        u=unit(unit(r[j+1]-r[j])+unit(r[j+2]-r[j+1]))
        o=(m.v-r[j+1])/q.scale
        d=o@u
        radial=mag(o-d[:,None]*u)
        region=(w[f].max(1)>.53)&(abs(d)[f].min(1)<.18)
        ix,ids=np.unique(f[region],return_inverse=True)
        self.v=ix;self.f=ids.reshape(-1,3)
        # Start beyond the distal cuff edge. Let the field diffuse
        # across the remaining sleeve, with the fixed cores held.
        mask=ramp(d,-.210,-.050)*ramp(d,.191,.044)
        mask*=ramp(radial,.164,.118)*ramp(np.maximum(w,w0),.20,.80)
        a=mask[m.ids]
        smooth=m.loft(m.anchor*np.tile(a[:,None],(1,3)))[:,0]
        weights=np.clip(smooth,0,1)*ramp(a,.0,.235)
        if q.name in ('Jacket','Leather'):
            # Keep the skin of the armpit at the torso. Clipping a
            # diffused field by a rapidly changing mixed-bone weight
            # introduces a sharp crease in the unguarded deltoid.
            s=1. if j==5 else -1.
            soft=m.loft(m.anchor*np.tile(smooth[:,None],(1,3)))[:,0]
            weights=np.clip(soft,0,1)*ramp(m.v[m.ids,0]*s,.160,.239)
            weights*=ramp(m.v[m.ids,2],1.363,1.228)
        if q.name=='Metal':
            weights*=ramp(d[m.ids],.081,.002)*ramp(q.edge_falloff[m.ids],0.,.54)
        pick=weights>1.e-7
        self.ids=m.ids[pick];self.pull=weights[pick,None]
        angle=np.arange(32)*(np.pi/16)
        self.R=np.stack([np.cos(angle),np.sin(angle)])
    def cut(self,q,v):
        j=self.j;P=q.p[j+1]
        U=unit(P-q.p[j]);V=unit(q.p[j+2]-P)
        B=unit(U+V)
        a=unit(V-U)
        if mag(a)<.9:return None
        basis=np.stack([a,np.cross(B,a),B])
        z=(v[self.v]-P)@basis.T
        h=z[:,2]>0
        n=h[self.f].sum(1)
        t=z[self.f[(n>0)&(n<3)]]
        if not len(t):return None
        first=t.reshape(-1,3);second=np.roll(t,1,1).reshape(-1,3)
        k=(first[:,2]>0)!=(second[:,2]>0)
        d=first[k];e=second[k]
        ends=d[:,:2]+(e[:,:2]-d[:,:2])*(d[:,2:3]/(d[:,2:3]-e[:,2:3]))
        return ends,basis
    def support(self,q,v,radius):
        section=self.cut(q,v)
        if section is None:return
        ends,basis=section
        support=(ends@self.R).max(0)
        # Combine directions to avoid a change of constraint making a
        # visible step at neighbouring angles of the arm.
        low=support.min()
        deficit=radius*q.scale-low
        if deficit<=0:return None
        pressure=np.exp(np.clip((low-support)/.0037,-35.,0.))
        direction=unit(basis[:2].T@(self.R@pressure))
        length=min(.041*q.scale,deficit)*ramp(deficit,0.,.006)
        return direction*length
    def expand(self,q,v,span):
        # Restore a compressed diameter without scaling the entire sleeve.
        # Use paired first hits so a nearby spike cannot inflate the width.
        j=self.j
        free=ramp(q.p[j+1,2]/q.scale,.115,.180)
        if free<=0:return
        section=self.cut(q,v)
        if section is None:return
        ends,A=section
        ray=(ends@self.R).reshape(-1,2,32)
        side=np.roll(ray,8,axis=2)
        a=side[:,0];b=side[:,1]
        mask=(a>0)!=(b>0)
        t=np.divide(a,a-b,out=np.zeros_like(a),where=mask)
        hit=ray[:,0]+(ray[:,1]-ray[:,0])*t
        radii=np.min(np.where(mask&(hit>0),hit,np.inf),axis=0)
        if not np.isfinite(radii).all():return
        width=radii[:16]+radii[16:]
        delta=span-width
        peak=delta.max()
        if peak<=0:return
        pressure=ramp(delta,.0,.010)*np.exp((delta-peak)/.005)
        pressure=pressure/max(pressure.sum(),1.)
        axis=A[:2].T@self.R[:,:16]
        vec=(axis*(pressure*np.minimum(delta,.023)))@axis.T
        d=v[self.ids]-q.p[j+1]
        norm=mag(d)
        add=(d@vec)*self.pull*ramp(norm,.134,.081)[:,None]*15.
        # Fade back to the original support at a grounded elbow.
        add*=free
        add[:,2]=np.maximum(add[:,2],-np.maximum(0.,v[self.ids,2]-.0001))
        v[self.ids]+=add
    def adjust(self,q,v,radius):
        if q.name=='Metal'and self.j<12:
            j=self.j
            fx,fy,fz=q.d[1].T@unit(q.p[j+1]-q.p[j])
            radius-=.005*ramp(fy,.47,.61)*ramp(fz,-.41,-.63)
        shift=self.support(q,v,radius)
        if shift is None:return
        # Keep the point of the elbow planted against the ground.
        if shift[2]<0.:
            height=np.min(v[self.ids,2]/self.pull[:,0])
            shift[2]=max(shift[2],-max(height-.00004,0.))
        v[self.ids]+=self.pull*shift
        return shift

def brace(q,m,v,radius=.022):
    if not hasattr(m,'hinges'):
        joints=(5,9,12,16)if q.name=='Metal'else (5,9)
        m.hinges=[Hinge(q,j,m)for j in joints]
    if q.name=='Metal':radius=.020
    out=[h.adjust(q,v,radius if h.j<12 else .022)for h in m.hinges]
    if q.name=='Metal':
        for h in m.hinges[:2]:
            h.expand(q,v,.073)
    if q.name=='Jacket':m.hinges[0].expand(q,v,.069)
    if q.name=='Leather':
        for h in m.hinges:h.expand(q,v,.070)
    return out
