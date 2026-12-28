"""Pose-dependent roll at the inside of a bent joint.
Use registered material distance from the crease, not the posed nearest
point. This works through a full flexion when the two surfaces exchange
order under an ordinary rigid blend. Taper before wrists, soles and hip.
"""
from motion22 import *
from cloth22 import ramp
class Crease:
    def __init__(self,q,j):
        rest=np.linalg.inv(q.bind)[:,:3,3]
        axis=unit(rest[j+2]-rest[j])
        self.j=j
        arm=j<12
        proximal=q.w[:,j]+q.w[:,j+1]
        r=(q.v-rest[j+1])@axis/q.scale
        high,low=(.254,.108)if arm else (.347,.143)
        weight=ramp(abs(r),high,low)*ramp(proximal,.06,.97)
        ix=self.ids=np.flatnonzero(weight>.0000001)
        self.weight=weight[ix]
        self.r=r[ix]
        self.arm=arm
    def correct(self,q,v):
        j=self.j
        z=q.p[j+1]
        u=unit(z-q.p[j]);w=unit(q.p[j+2]-z)
        ang=float(angle(u,w))
        amp,first,peak,span,depth,start=((.032,60,147,.065,.070,-.005)
                                      if self.arm else (.091,67,162,.068,.077,-.021))
        if ang<=first:return
        strength=amp*ramp(ang,first,peak)*q.scale
        axis=unit(w+u);inside=unit(w-u)
        ix=self.ids
        c=(v[ix]-z)/q.scale
        x=c@axis;y=c@inside
        h=np.tanh(self.r/span)
        close=ramp(h*x,.20,.006)
        if self.arm:
            dx=strength*h*close*ramp(y,start,depth)*self.weight
            v[ix]+=dx[:,None]*axis
            return
        # Pressure on the rear of the thigh saturates where the calf
        # is close. Ease displaced tissue outwards on both sides.
        amount=ramp(ang,60.,100.)*self.weight*q.scale
        h=np.tanh(self.r/.044)
        comp=h*x
        pressure=(np.sqrt(comp*comp+.035**2)-comp)*.5
        out=h*(pressure+.017*ramp(y,-.07,.12))
        dx=(out-(1.-h*h)*x*.35)*amount*ramp(y,-.013,.074)
        side=unit(np.cross(axis,inside))
        ds=(c@side)*.05*amount*ramp(y,.030,.115)
        v[ix]+=dx[:,None]*axis+ds[:,None]*side
def folds(q,v):
    if not hasattr(q,'rolls'):
        q.rolls=tuple(Crease(q,j)for j in (5,9,12,16))
    for c in q.rolls:c.correct(q,v)
    for j in (12,16):inguinal(q,v,j)
    x=getattr(q,'sample',None)
    stretch=other=0.
    if x and x.k in ('classic/interact','body/Collect'):
        t=getattr(x,'interactionTime',x.i+(.5 if x.clip=='Collect' else 0.))
        stretch=np.interp(t,[1,2,2.5,3,4,5,6,7],[0,.012,.030,.029,.022,.022,.010,0])
        other=np.interp(t,[5,5.5,6],[0,.009,0])
    sleeve(q,v,5,.036+other)
    sleeve(q,v,9,.036+stretch)
def inguinal(q,v,j):
    # Shift the crease out of the thigh as the hip closes over the belt.
    down=-q.d[0,:,2]
    axis=unit(q.p[j+1]-q.p[j])
    bend=angle(down,axis)
    if bend<=75:return
    if not hasattr(q,'hipfold'):q.hipfold={}
    if j not in q.hipfold:
        k=q.v/q.scale
        leg=np.linalg.inv(q.bind)[j,2,3]/q.scale-k[:,2]
        x=k[:,0]*(1 if j==12 else -1)
        m=ramp(x,.01,.086)*ramp(x,.29,.232)*ramp(k[:,1],-.052,.064)*ramp(abs(leg),.296,.142)
        ids=np.flatnonzero(m>0)
        r=leg[ids];h=np.tanh((r-.019)/.052)
        q.hipfold[j]=(ids,h,m[ids]*(.78*h+.22*ramp(r,-.016,.037)))
    ids,h,shape=q.hipfold[j]
    line=unit(down+axis)
    c=(v[ids]-q.p[j])/q.scale
    pull=shape*ramp(c@unit(axis-down),-.01,.155)*ramp(h*(c@line),.212,.015)
    v[ids]+=(pull*.027*q.scale*ramp(bend,75,116))[:,None]*line

def sleeve(q,v,j,amount=.036):
    # Compliant armpit between two surfaces which are separate below
    # the armhole yet share vertices around its perimeter.
    if not hasattr(q,'armfold'):q.armfold={}
    s=1 if j==5 else -1
    if j not in q.armfold:
        rest=np.linalg.inv(q.bind)[:,:3,3]
        a,y,z=(q.v/q.scale).T
        r=(q.v-rest[j])@unit(rest[j+1]-rest[j])/q.scale
        width=s*a
        clip=ramp(abs(y),.245,.161)*ramp(width,.112,.185)*ramp(width,.390,.315)*ramp(z,1.56,1.415)*ramp(z,1.118,1.211)
        clip*=ramp(r,.340,.208)
        ids=np.flatnonzero(clip>0)
        b=q.w[ids,j]+q.w[ids,j+1]
        h=mix(np.tanh((width[ids]-.204)/.043),np.tanh((b-.43)/.39),.83)
        q.armfold[j]=ids,h,clip[ids]
    axis=s*q.d[1,:,0];fy=q.d[1,:,1]
    arm=unit(q.p[j+1]-q.p[j])
    strength=amount*q.scale*ramp(arm@axis,.714,-.025)*ramp(arm@q.d[1,:,2],.82,.42)
    if not strength:return
    ids,h,mask=q.armfold[j]
    out=unit(axis+fy*(arm@fy)*.26)
    y=(v[ids]-q.p[j])@out/q.scale
    delta=strength*np.where(h>0,h,h*.79)*mask*ramp(h*y,.19,.026)
    v[ids]+=delta[:,None]*out

class Pad:
    """Free material at a hinge with a rigid shell on the distal link."""
    def __init__(self,q,j):
        self.j=j
        rest=np.linalg.inv(q.bind)[:,:3,3]
        arm=j<12
        line=unit(rest[j+2]-rest[j])
        r=(q.v-rest[j+1])@line/q.scale
        alpha=ramp(q.w[:,j]+q.w[:,j+1],.06,.97)
        alpha*=ramp(-r,.254 if arm else .342,.096 if arm else .154)*ramp(r,.065,.006)
        alpha*=~q.fixed
        ix=self.ids=np.flatnonzero(alpha>0)
        self.r=r[ix]
        self.alpha=alpha[ix]
    def apply(self,q,v,depth,slack,gain,begin,end,offset,blend):
        j=self.j
        pivot=q.p[j+1]
        u=unit(pivot-q.p[j]);w=unit(q.p[j+2]-pivot)
        a=ramp(angle(u,w),begin,end)
        if a==0:return
        axis=unit(w+u);inside=unit(w-u)
        ix=self.ids
        c=(v[ix]-pivot)/q.scale
        x,y=c@axis,c@inside
        h=np.tanh((-self.r+offset)/.046)
        d=x+slack
        pressure=(np.sqrt(d*d+.024**2)+d)*.5
        dv=h*pressure*blend+(1.-blend)*h*(slack+(np.sqrt(x*x+.038**2)+x)*.5)+(1.-h*h)*.34*x
        amount=a*self.alpha*ramp(y,-.016,depth)
        v[ix]-=axis*(dv*gain*amount*q.scale)[:,None]

def metal(q,v):
    if not hasattr(q,'freeroll'):q.freeroll=[Pad(q,j)for j in (12,16,5,9)]
    fixed=v.copy()
    for j in (5,9):sleeve(q,v,j,.044)
    for j in (12,16):inguinal(q,v,j)
    for c in q.freeroll:
        if c.j<12:c.apply(q,v,*getattr(q,'brace',(.072,.020,1.,61,108,.024,.97)))
        else:c.apply(q,v,*getattr(q,'heel',(.083,.046,1.26,43,116,.032,.2)))
    v[:]=mix(fixed,v,q.edge_falloff[:,None])
