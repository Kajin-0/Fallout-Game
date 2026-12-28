"""Reversible weight and gradient controls on the registered bind mesh.
No UV or index edits. Distances in metres, in the unposed registration.
"""
import ctypes as C
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import splu
from scipy.sparse.csgraph import dijkstra, connected_components
from rig import hmul
from motion22 import *
lib=C.CDLL(str(O/'surface22.so'))
for n in ('edgeRhs','hybrid','relax','settle'):getattr(lib,n).restype=None
def ref(a):
    assert a.flags.c_contiguous
    return C.c_void_p(a.ctypes.data)
def ease(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)
def ramp(x,a,b):return ease((x-a)/(b-a))
def real(x):return np.ascontiguousarray(x,np.float64)
def scale(w):
    a=np.maximum(w,0);a[a<1e-6]=0
    return a/a.sum(1,keepdims=True)
def adjacency(v,t):
    u,r=t.ravel(),np.roll(t,1,1).ravel()
    d=mag(v[u]-v[r])
    return csr_matrix((np.maximum(d,1.e-4),(u,r)),shape=(len(v),len(v)))
def smooth_field(graph,start,unknown,k):
    H=graph.copy()
    H.data=1./np.maximum(.001,H.data)
    H=H+H.T
    L=diags(np.asarray(H.sum(axis=1)).ravel())-H
    out=start.copy()
    keep=~unknown
    rhs=k*start-L@(start*keep)
    out[unknown]=splu((L+diags(k)).tocsc()[unknown][:,unknown]).solve(rhs[unknown])
    return out
def sleeve(q,w,g,j):
    """Separate the flank from the sleeve by paths along the garment, not
    nearest Euclidean distance. Constrain both sides of the axillary fold."""
    s=1 if j==5 else -1
    a,y,z=q.v.T.astype(float);a=a*s
    start=(z>.925)&(z<1.10)&(w[:,j+1]>.45)&(a>.27)
    d=dijkstra(g,directed=False,indices=np.flatnonzero(start),min_only=True)
    fixed=(a>.20)&(z<1.31)&(d<.173)
    # A quantitative way to keep the winding path around the underarm.
    shoulder=ramp(z,1.26,1.49)
    lateral=ramp(a,.169+.044*shoulder,.282+.020*shoulder)
    domain=(a>.103)&(z>1.135)&(z<1.56)
    start=np.where(fixed,1.,np.where(domain,lateral,0.))
    start[(z>1.547)&(a<.19)]=0
    alpha=smooth_field(g,start,domain&~fixed,np.where(z>1.354,8.,2.5))
    alpha=np.where(fixed,1.,ease(alpha))
    # Use signed position along the local elbow bisector.
    pts=np.linalg.inv(q.bind)[:,:3,3]
    bis=unit(unit(pts[j+1]-pts[j])+unit(pts[j+2]-pts[j+1]))
    fore=ramp((q.v-pts[j+1])@bis,-.074,.070)
    clav=ramp(a,.09,.24)*ramp(z,1.259,1.435)
    out=np.zeros_like(w)
    out[:,1]=(1-alpha)*(1-clav)
    out[:,j-1]=(1-alpha)*clav
    out[:,j]=alpha*(1-fore)
    out[:,j+1]=alpha*fore
    patch=ramp(a,.103,.155)*ramp(z,1.56,1.491)
    patch*=np.where(fixed,1.,ramp(z,1.135,1.206))
    patch=np.where(fixed,1.,patch)
    return mix(w,out,patch[:,None])
def vault(q,w,g):
    for j in (5,9):w=sleeve(q,w,g,j)
    # Do not transport the temple, ear or hair with the clavicle. Place the
    # blend below the mandible, with the collar handled by the chest.
    x,y,z=q.v.T
    head=ramp(z,1.509,1.593)*ramp(abs(x),.135,.095)
    head=np.maximum(head,ramp(z,1.551,1.583))
    w=mix(w,np.eye(20)[3],head[:,None])
    # Reduce cross-leg contamination while keeping a bridge down the inseam.
    for j,s in [(12,1),(16,-1)]:
        far=ramp(-s*x,.002,.039)
        w[:,0]+=far*w[:,j];w[:,j]*=1-far
    return w
def prepare(q):
    g=adjacency(q.v.astype(float),q.faces)
    w=real(q.w.copy())
    if q.name=='Vault':w=vault(q,w,g)
    elif q.name=='Jacket':
        from weave22 import jacket
        w=jacket(q,w,g)
    elif q.name=='Leather':
        from leather22 import weights
        w=weights(q,w,g)
    elif q.name=='Metal':
        from gear22 import metal
        w=metal(q,w,g)
    return scale(w)
class Garment:
    def __init__(self,q,soft=.105,hard=.019,dual=.74,fem=.78,iterations=2,gusset=0.,seat=0.,limit=None):
        self.limit=limit
        self.iterations=iterations
        q.input_weights=q.w.copy()
        self.w=prepare(q);q.w=self.w.astype('f')
        self.v=real(q.v)
        self.dual=dual
        f=q.faces
        a,b=f.ravel(),np.roll(f,1,1).ravel()
        edge=self.v[a]-self.v[b]
        lengths=mag(edge)
        area=.5*mag(np.cross(self.v[f[:,0]]-self.v[f[:,1]],self.v[f[:,2]]-self.v[f[:,1]]))
        # Use barycentric dual cell areas. Floor geometric sliver stiffness
        # for close paired vertices and avoid badly conditioned sharp seams.
        mass=np.bincount(a,np.repeat(area/3,3),minlength=len(self.v))
        s=np.clip(.009/np.maximum(lengths,.00025),.12,7.5)
        if fem:
            # Linear triangle strain uses cotangents at the opposite corner.
            # Include a weak edge spring on very narrow or degenerate faces.
            z=np.roll(f,-1,1).ravel()
            cot=np.einsum('ij,ij->i',self.v[a]-self.v[z],self.v[b]-self.v[z])/np.maximum(np.repeat(2*area,3),1.e-12)
            s=mix(s,cot,fem)
        strength=np.full(len(f),fem)
        if gusset or seat:
            x,y,z=self.v[f].mean(1).T
            seam=np.exp(-((abs(x)-.202)/.047)**2-((z-1.287)/.094)**2)
            inseam=np.exp(-(x/.092)**2-((z-.822)/.113)**2)
            weights=1.+gusset*seam+seat*inseam
            if q.name=='Jacket':
                # Spread tension at the narrow return under the fixed
                # rear hem of the shoulder shield.
                weights+=6.8*np.exp(-((x-.208)/.043)**2-((y+.163)/.034)**2-((z-1.423)/.039)**2)
                # Stitching along the upper edge of the buckle and
                # the underside of the shin guards.
                weights+=3.6*np.exp(-(x/.094)**2-((y-.110)/.041)**2-((z-1.146)/.052)**2)
                weights+=2.7*np.exp(-((abs(x)-.245)/.081)**2-((y+.127)/.092)**2-((z-.152)/.079)**2)
            if q.name=='Leather':
                # Spread load at the two fasteners and under the yoke.
                lip=(np.abs(x)-.081)/.055
                weights+=2.5*np.exp(-lip*lip-((z-1.372)/.075)**2-((y-.157)/.076)**2)
                weights+=2.4*np.exp(-((np.abs(x)-.119)/.051)**2-((z-1.108)/.049)**2-((y-.151)/.069)**2)
                weights+=3.5*np.exp(-((abs(x)-.215)/.037)**2-((z-1.374)/.046)**2)
                weights+=6.8*np.exp(-((abs(x)-.249)/.045)**2-((z-1.421)/.050)**2-((y+.141)/.064)**2)
                # Follow the curved return at the front rivets while the
                # upper arm sweeps across the body. Distribute the motion at the
                # breastplate edge and the central clasp.
                weights+=13.*np.exp(-((abs(x)-.195)/.040)**2-((y-.080)/.051)**2-((z-1.387)/.054)**2)
                weights+=6.1*np.exp(-((abs(x)-.076)/.042)**2-((y-.172)/.053)**2-((z-1.352)/.046)**2)
                weights+=3.6*np.exp(-(x/.085)**2-((y-.134)/.047)**2-((z-1.10)/.042)**2)
                weights+=13.*np.exp(-((abs(x)-.119)/.043)**2-((y-.142)/.070)**2-((z-1.464)/.038)**2)
                weights+=1.7*np.exp(-((abs(x)-.102)/.083)**2-((y-.145)/.085)**2-((z-1.411)/.090)**2)
            s*=np.repeat(weights,3)
            strength*=weights
        stiffness=csr_matrix((s,(a,b)),shape=(len(self.v),len(self.v)))
        stiffness=stiffness+stiffness.T
        L=diags(np.asarray(stiffness.sum(axis=1)).ravel())-stiffness
        x,y,z=q.v.T
        # Closely follow single-bone regions. Yield a wider band where there
        # is substantial counterrotation across the blend.
        fade=ramp(self.w.max(1),.985,.68)
        r=hard+(soft-hard)*fade
        r=np.maximum(r,ramp(abs(x),.115,.24)*ramp(z,1.078,1.20)*ramp(z,1.535,1.43)*.038)
        r=np.maximum(r,ramp(z,.68,.83)*ramp(z,1.07,.93)*ramp(abs(x),.27,.22)*.037)
        if q.name=='Leather':
            # Support the collar on the upper ribs. The outward drag
            # from the caps otherwise lifts it into the lowered chin.
            hold=ramp(z,1.355,1.452)*ramp(z,1.558,1.494)*ramp(abs(x),.171,.111)*ramp(y,-.005,.051)
            r=np.minimum(r,mix(np.full_like(r,.18),np.full_like(r,.020),hold))
        self.free=(self.w.max(1)<.99999)|(r>hard+.000001)
        if q.name=='Metal':
            self.free|=((z>1.020)&(z<1.56)&(abs(x)>.11))|((z>.100)&(z<.186))|((z>.431)&(z<.684))
        if q.name in ('Jacket','Vault','Leather'):
            # Allow the single-link, soft shirt and sleeve faces adjacent
            # to stiff regions to take part in the corrective solve.
            self.free|=((z>.954)&(z<1.565))|((z>.390)&(z<.955))
        # Grow a smooth boundary into the rigidly held core.
        self.free=(self.free|(stiffness@self.free.astype(float)>0))
        self.free&=~((self.w[:,3]>.99999)|(self.w[:,7]>.99)|(self.w[:,11]>.99))
        self.free&=~(getattr(q,'plantar',z<.112)&(self.w[:,14]+self.w[:,15]+self.w[:,18]+self.w[:,19]>.94))
        if hasattr(q,"fixed"):self.free[q.fixed]=False
        if self.limit:
            self.tris=np.ascontiguousarray(f[self.free[f].any(1)],'i')
            self.strength=real(strength[self.free[f].any(1)])
        self.ids=ids=np.flatnonzero(self.free)
        anchor=np.maximum(mass,.0000015)/r**2*(3.6-1.6*fem)
        brace={'Vault':.016,'Metal':.021,'Jacket':.012,'Leather':.015}.get(q.name)
        A=(L+diags(anchor)).tocsc()[ids][:,ids]
        if len(self.v)>90000 or brace:
            from panel22 import Solver
            self.solve=Solver(A)
        else:self.solve=splu(A,permc_spec='MMD_AT_PLUS_A').solve
        if q.name in ('Vault','Metal','Jacket','Leather'):
            from panel22 import Solver
            density=np.maximum(mass,.0000015)*2./.011**2
            self.anchor=density[ids,None]
            self.loft=Solver((L+diags(density)).tocsc()[ids][:,ids])
        if brace:
            from sling22 import Support
            self.sling=Support(q,self,mass,A,brace)
        use=self.free[a]|self.free[b]
        self.edges=np.ascontiguousarray(np.column_stack([a[use],b[use]]),'i')
        self.s=real(s[use])
        self.hom=np.c_[self.v,np.ones(len(self.v))]
    def skin(self,q):
        fit=self.sling.factor() if hasattr(self,'sling')else self.solve
        t=q.matrices()@q.bind
        if hasattr(q,'plate_frames'):
            from gear22 import wearable
            t=wearable(q,t)
        r=Rot.from_matrix(t[:,:3,:3]).as_quat()
        for j,k in enumerate(PARENT):
            if k>=0 and r[j]@r[k]<0:r[j]*=-1
        dual=np.c_[r,.5*hmul(np.c_[t[:,:3,3],np.zeros(20)],r)]
        pairs=real(self.w@dual)
        rot=real(pairs[:,:4])
        transform=(self.w@t[:,:3].reshape(20,12)).reshape(-1,3,4)
        linear=real(np.einsum('ijk,ik->ij',transform,self.hom))
        if hasattr(q,'buckle'):
            # A single rigid clasp sliding with the belt. Its transform
            # follows the pelvis/chest rotation blend without contraction.
            ids=q.buckle
            v0,dual0,v1=real(self.v[ids]),real(pairs[ids]),real(linear[ids])
            tmp=np.empty_like(v1)
            lib.hybrid(len(tmp),ref(v0),ref(dual0),ref(v1),C.c_double(1.),ref(tmp))
            linear[ids]=tmp
        goal=np.empty_like(self.v)
        lib.hybrid(len(goal),ref(self.v),ref(pairs),ref(linear),C.c_double(self.dual),ref(goal))
        rhs=np.zeros_like(self.v)
        lib.edgeRhs(len(self.edges),ref(self.edges),ref(self.s),ref(self.v),ref(goal),ref(rot),ref(rhs))
        goal[self.ids]+=fit(rhs[self.ids])
        if self.iterations:
            local=np.empty_like(rot)
            for i in range(self.iterations):
                lib.relax(len(goal),len(self.edges),ref(self.edges),ref(self.s),ref(self.v),ref(goal),ref(rot),ref(local),C.c_double(.055),C.c_double(.96))
                lib.hybrid(len(goal),ref(self.v),ref(pairs),ref(linear),C.c_double(self.dual),ref(goal))
                rhs.fill(0)
                lib.edgeRhs(len(self.edges),ref(self.edges),ref(self.s),ref(self.v),ref(goal),ref(local),ref(rhs))
                goal[self.ids]+=fit(rhs[self.ids])
        if q.name=='Vault':
            from fold22 import folds
            folds(q,goal)
            import seam22
            seam22.vault(q,goal)
        if q.name=='Metal':
            from fold22 import metal
            metal(q,goal)
        if q.name in ('Jacket','Leather'):
            import weave22
            weave22.drape(q,goal)
            if q.name=='Jacket':weave22.correct(q,goal)
            if q.name=='Leather':
                from leather22 import relax
                relax(q,goal)
        if hasattr(self,'loft'):
            from mass22 import adapt
            adapt(q,goal)
            from trim22 import solve
            solve(q,goal)
        if self.limit:
            steps,hi,lo,normal,gain=self.limit
            rotations=real(transform[:,:,:3])
            for _ in range(steps):
                rhs.fill(0)
                lib.settle(ref(self.tris),len(self.tris),ref(self.v),ref(goal),ref(rotations),ref(self.strength),ref(rhs),
                           *map(C.c_double,(hi,lo,normal,gain)))
                goal[self.ids]+=fit(rhs[self.ids])
        if q.name=='Vault':
            seam22.vault(q,goal,.24)
        if q.name=='Jacket':
            weave22.correct(q,goal,True)
            for _ in range(3):
                rhs.fill(0)
                lib.settle(ref(self.tris),len(self.tris),ref(self.v),ref(goal),ref(rotations),ref(self.strength),ref(rhs),
                           *map(C.c_double,(1.40,.56,.15,1.38)))
                goal[self.ids]+=fit(rhs[self.ids])
        if q.name=='Metal':
            import seam22
            seam22.metal(q,goal)
            # Balance concentrated loads along neighbouring triangles
            # before a smaller release at the compressed crease.
            for _ in range(2):
                rhs.fill(0)
                lib.settle(ref(self.tris),len(self.tris),ref(self.v),ref(goal),ref(rotations),ref(self.strength),ref(rhs),
                           *map(C.c_double,(1.405,.56,.16,1.38)))
                goal[self.ids]+=fit(rhs[self.ids])
            seam22.metal(q,goal,True)
        if q.name in ('Vault','Metal','Jacket','Leather'):
            from hinge22 import brace
            brace(q,self,goal)
        # Roll the upper lip of the suit collar out around the jaw.
        # Keep the stitched back seated over the bottom of the head.
        if q.name=='Vault':
            if not hasattr(q,'collar_give'):
                x,y,z=self.v.T
                q.collar_give=ramp(z,1.490,1.556)*ramp(z,1.638,1.592)*ramp(y,.077,.030)*ramp(abs(x),.132,.088)
            u=(goal-t[3,:3,3])@t[3,:3,:3]
            lift=ramp(u[:,2],1.518,1.573)
            contact=ramp(u[:,1],-.051,-.004)*ramp(abs(u[:,0]),.027,.058)
            local=np.column_stack([.003*np.clip(u[:,0]/.065,-1,1),-.0015*ramp(u[:,1],.009,-.079),-.008*contact])
            goal+=(q.collar_give*lift)[:,None]*(local@t[3,:3,:3].T)
        if q.name in ('Metal','Jacket','Leather'):
            from neck22 import seat
            seat(q,self.v,t,goal)
        return goal

def install(q,**opts):
    from pads22 import shape
    if q.name=='Vault':opts=dict(dict(soft=.132,hard=.025,iterations=3,fem=.81,gusset=24.,seat=4.5,limit=(4,1.449,.54,.112,1.40)),**opts)
    if q.name=='Metal':opts=dict(dict(soft=.202,hard=.046,iterations=4,fem=.72,gusset=2.,seat=4.5,limit=(4,1.46,.55,.16,1.38)),**opts)
    if q.name=='Jacket':opts=dict(dict(soft=.16,hard=.04,iterations=3,fem=.90,gusset=11.,seat=5.,limit=(3,1.40,.54,.13,1.36)),**opts)
    if q.name=='Leather':
        from leather22 import belt
        belt(q)
        opts=dict(dict(soft=.183,hard=.043,iterations=3,fem=.81,gusset=7.,seat=5.,limit=(4,1.41,.53,.16,1.37)),**opts)
    from cuff22 import seat
    seat(q)
    q.grip_surface=shape
    q.garment=Garment(q,**opts)
    q.deform=lambda: q.garment.skin(q)
    return q
