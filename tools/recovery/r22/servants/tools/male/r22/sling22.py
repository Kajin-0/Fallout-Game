"""Pose-dependent sleeve support. Carry two garment systems on the same
domain. The stiffer ring keeps the elbow centered during a raised reach.
The loose system lets the fabric slip when compressed against the floor,
flank or back. Both sides are driven independently in the chest frame.
"""
from cloth22 import *
from panel22 import Solver
class Support:
    def __init__(self,q,m,mass,A,radius):
        rest=np.linalg.inv(q.bind)[:,:3,3]
        self.q=q
        self.m=m
        pull=np.zeros(len(m.v))
        for j in (5,9):
            axis=unit(unit(rest[j+1]-rest[j])+unit(rest[j+2]-rest[j+1]))
            offset=(q.v-rest[j+1])/q.scale
            y=offset@axis
            r=mag(offset-y[:,None]*axis)
            limb=m.w[:,j]+m.w[:,j+1]
            belt=ramp(y,-.195,-.052)*ramp(y,.123,.015)
            belt*=ramp(limb,.26,.87)*ramp(r,.145,.109)
            pull+=belt*np.maximum(mass,.0000015)*2./radius**2
        self.inset=Solver((A+diags(pull[m.ids])).tocsc())
        self.right=ramp(m.v[m.ids,0]/q.scale,-.103,.103)[:,None]
    def strength(self,j):
        q=self.q
        u=q.p[j+1]-q.p[j];v=q.p[j+2]-q.p[j+1]
        fx,fy,fz=q.d[1].T@unit(u)
        high=ramp(fz,-.685,-.425)
        open_arm=ramp(fy,-.056,.485)
        # On the outward return the forearm rotates into the inner rim.
        # Release the sleeve as the upper arm rolls away from the chest.
        twist=np.degrees(Rot.from_matrix(q.d[j].T@q.d[j+1]).as_rotvec()[1])
        carry=1.-ramp(fx*(1. if j==5 else -1.),.425,.676)*ramp(abs(twist),36.,62.)
        bend=angle(u,v)
        height=q.p[j+1,2]/q.scale
        normal=high*open_arm*carry*ramp(bend,13.,42.)*ramp(bend,141.,117.)*ramp(height,.118,.22)
        # Keep the elbow in the fold on a reaching arm, even when it is
        # swept behind the torso or the elbow has fully extended. Release
        # the back of the sleeve at ground level under the actor's weight.
        reach=ramp(fz,-.596,-.163)
        if q.name=='Vault':
            reach*=ramp(height,.037,.070)*mix(ramp(fy,-.064,.21),1.,ramp(height,.084,.17))
            return max(normal,.837*reach)
        if q.name=='Metal':
            # A flared bracer approaches the biceps as the forearm
            # rolls underneath the arm. Keep room on the inside edge.
            from arcs22 import dial
            side=1 if j==5 else -1
            pronation=side*dial(q,q,j+1)
            rim=ramp(pronation,24,42)*ramp(bend,67,82)*ramp(fx*side,.45,.69)
            # Let the upper arm rotate under the rear edge of the cap.
            cap=ramp(-side*dial(q,q,j),11,40)*ramp(fz,.13,.32)*ramp(bend,56.,39.)
            # At the transition from side reach to hands-out landing the
            # biceps is outside the flare. Carry the bend on the humerus
            # so the unbraced inner elbow cannot collapse under pronation.
            fall=ramp(fx*side,.585,.695)*ramp(fz,-.711,-.567)*ramp(fz,-.259,-.461)
            fall*=ramp(fy,.118,.302)*ramp(pronation,26.,47.)*ramp(bend,58.,81.)*ramp(bend,104.,90.)
            return max(normal,.97*fall,.96*reach*(1.-rim)*(1.-.86*cap))
        if q.name=='Leather':return max(normal,.92*reach*ramp(height,.072,.146))
        if q.name=='Jacket':
            # The riveted sleeve lies flat above the shoulder in prone
            # poses. Allow the elbow patch to slide under that load.
            weight=ramp(fz,.54,.86)*ramp(height,.34,.18)
            return max(normal,.96*reach*(1.-weight))
        return normal
    def factor(self):
        l,r=self.strength(9),self.strength(5)
        if max(l,r)==0:return self.m.solve
        if min(l,r)==1:return self.inset
        w=mix(l,r,self.right)
        def apply(rhs):
            return mix(self.m.solve(rhs),self.inset(rhs),w)
        return apply
