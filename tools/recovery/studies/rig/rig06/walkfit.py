"""Bounded shared gait solver. First-surface derivatives in controller
coordinates. No bone lengths, camera parameters or vertices are variables.
Each block contributes to the same normal equations, including the shared
planted frame, cadence and wardrobe regularization."""
from motion_data import *
from drivers import Variables,dress
from sculpt import edges,correspond,derivatives
from scipy.linalg import cho_factor,cho_solve
import time
def named(n):return n.rstrip('RL')
def update(x,bounds,A,b,damp,step):
    D=np.diag(A)
    A=A+np.diag(damp*(D+30))
    lo,hi=(bounds-x[:,None]).T
    lo=np.maximum(lo,-step);hi=np.minimum(hi,step)
    # Small active-set box step. Re-evaluate bounds on every linearization.
    fixed=np.zeros(len(x),bool);d=np.zeros(len(x))
    for i in range(20):
        free=~fixed
        m=A[np.ix_(free,free)]
        d[free]=cho_solve(cho_factor(m),b[free]-A[np.ix_(free,fixed)]@d[fixed])
        at=(d<lo)|(d>hi)
        d=np.clip(d,lo,hi)
        if not np.any(at):break
        fixed|=at
    return d
class Fit:
 def __init__(self,root,level=0,sc=2):
    self.root=Path(root);self.level=level
    self.models={h:Look(root,who(h),spec(h),factor=sc) for h in [True,False]}
    self.scale=sc;self.v=Variables();self.sc=sc;self.refs={}
    self.cache={}
    self.regularize()
    for h in [True,False]:
        for i in range(8):
            refs=self.refs[h,i]=[]
            for k,d,names,pts,M in visible_names(h,i):
                a=target(h,k)
                x=np.repeat(np.repeat(a,sc,axis=0),sc,axis=1)
                cam=M.copy();cam[:2]*=sc
                q,N=edges(x,sigma=.74*sc)[:2]
                sd=nd.gaussian_filter(signed(x).astype('f4')/sc,sc*.54)
                refs.append((k,d,names,pts,M,cam,x,q,N,sd))
 def regularize(self):
    v=self.v;n=len(v.origin);prior=np.zeros((n,n))
    def linear(ids,weights,p):
        prior[np.ix_(ids,ids)]+=np.outer(weights,weights)*p
    for j,(h,i,name) in enumerate(v.label):
        s=named(name)
        # The track is a global degree of freedom. Normalize against the seed.
        bias=67. if i<0 else 27.
        if s in ['arm','bend','knee','out','height','advance','stride','lift','pitch','side']:bias*=.60
        if s in ['palm','adduct','pronate','turn','mount','reach','shrug','gaze','nod']:bias*=1.5
        if s in ['flex','flair','ear','bank']:bias*=2.
        prior[j,j]+=bias
        if i<0:
            if name.endswith('R'):linear([j,v.index[h,i,name[:-1]+'L']],[1,-1],115.)
        else:
            # Penalize oscillation of the correction, not the source rhythm.
            p,q=(i-1)%8,(i+1)%8
            l,r=v.index.get((h,p,name)),v.index.get((h,q,name))
            if l is not None and r is not None and s not in ['pitch','flex']:
                w=7. if s in ['side','twist','arm','bend','out','knee','advance'] else 17.
                linear([l,j,r],[.5,-1,.5],w*2.)
            if name.endswith('R'):
                u=v.index.get((h,(i+4)%8,name[:-1]+'L'))
                if u is not None:linear([j,u],[1,-1],8.)
        if h:
            k=v.index[False,i,name]
            share=28. if s in ['hips','twist','arm','knee','bend','pitch','flex','stride'] else 11.
            linear([j,k],[1,-1],share)
    self.prior=prior
 def state(self,h,i,x):
    row=self.v.row(h,i,x)
    c,drop=dress(row,i,h,True)
    model=self.models[h];b=model.bones
    sol=b.solve(c);m=sol[0]
    pts=annot(h,b,sol)
    if not h:
        # Use the same archived landmarks as the score.
        def joint(n,o):
            ix=b.index[n]
            return m[ix,:,:3]@(b.rest[n]+o)+m[ix,:,3]
        pts=dict(pts,crown=joint('head',[0,.047,.299]))
        for side,j in SIDES:
            pts['heel'+side]=joint('foot.'+side,[0,-.12,-.125])
            pts['toe'+side]=joint('toe.'+side,[0,.139,-.036])
    residual=[]
    for k,d,names,marks,M,*_ in self.refs[h,i]:
        for n in names:
            offset=M[:2,:3]@pts[n]+M[:2,3]-marks[n][:2]
            if h:s={'belt':2.4,'ear':1.83,'shoulder':1.,'elbow':1.33,'wrist':2.1,'knee':1.5,'ankle':1.28,'heel':1.22,'toe':1.55}[named(n)]
            else:s={'crown':3.1,'shoulder':2.82,'elbow':3.12,'wrist':4.42,'knee':2.2,'heel':2.07,'toe':2.77}[named(n)]
            if not h:s*=np.sqrt(np.clip(marks[n][2]/.68,.35,1.2))
            residual.extend(offset*(s/(1+(offset/13.)**2)**.17))
    if self.level>=2:residual=self.readings(h,i,pts,residual)
    guards=safety(h,c,sol)
    if h and getattr(self,"round",0):
        guards[[4,6,8,16,18,20]]*=.31
    return m,np.r_[residual,guards,drop*850.],max(guards)
 def equation(self,h,i,x,diff=.0015):
    model=self.models[h]
    mat,res,g=self.state(h,i,x)
    vals=[self.state(h,i,x+delta) for delta in np.eye(len(x))*diff]
    dm=(np.stack([d[0] for d in vals])-mat)/diff
    self.cache[h,i]=(mat,dm)
    U=(np.stack([d[1] for d in vals])-res).T/diff
    A=U.T@U;b=-U.T@res;scores=[];errors=[]
    for k,d,names,marks,M,cam,xref,q,N,sd in self.refs[h,i]:
        t,uv,z=model.F(model.v,model.f,camera_x(cam,mat))
        m=t>=0
        val=test.iou(m,xref);scores.append(val)
        p,n,y,xp=edges(m,sigma=.785*self.scale)
        idx,normal,dist,w=correspond(p,n,q,N,self.scale)
        # Compact repeated boundary rows. The integral pressure supplements
        # reciprocal edge matches at nearly tangent hands or crossed legs.
        den=np.bincount(idx,w,minlength=len(p))
        tot=np.bincount(idx,w*dist,minlength=len(p))
        signed_dist=nd.map_coordinates(sd,(p[:,::-1]-.5).T,order=1)
        width=(5.8 if h else 4.45)
        share=.42;force=1.
        if self.level>=2:width,share,force=self.edge_weights(k,h,val)
        press=np.tanh(signed_dist/width)*width
        den=(1-share)*den+share/self.scale
        tot=(1-share)*tot+share*press/self.scale
        gap=tot/den
        faces=model.f[t[y,xp]]
        u,v=uv[y,xp].T;st=np.c_[1-u-v,u,v]
        P=derivatives(model.v,faces,st,n@M[:2,:3],mat,dm)
        balance=1+np.clip((.805-val)*9.,0.,.82)
        if hasattr(self,"weight"):
            den*=self.weight(k,h,faces,model,p,mat)
        den*=force*balance*(12600 if h else 11000)*self.scale**2/np.sum(m|xref)
        A+=(P.T*den)@P;b+=P.T@(gap*den)
        errors.append(np.mean(abs(gap)))
    return A,b,scores,errors,g,round(float(np.mean(abs(res))),4)
 def added(self,x,A,b):return 0.
 def fit(self,dest,initial=None,count=12):
    dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
    x=self.v.unpack(read(initial)) if initial else np.zeros(len(self.v.origin))
    x=np.clip(x,*self.v.limits.T)
    if getattr(self,'fixBase',False):
        for ix,(h,i,n) in enumerate(self.v.label):
            if h:self.v.limits[ix]=x[ix]
    start=time.monotonic();log=[];best=-1e9
    for step in range(count+1):
        A=self.prior.copy();b=-(self.prior@x);summary={};quality=0.
        for h in [True,False]:
            scores=[];errors=[];guards=[];penalty=[]
            for i in range(8):
                inds=self.v.by[h,i]
                if step==0 or not (h and getattr(self,'fixBase',False)):
                    if step==0 and i==0 and h:self.frozen={}
                    self.frozen[h,i]=self.equation(h,i,x[inds])
                AA,bb,s,e,g,pen=self.frozen[h,i]
                A[np.ix_(inds,inds)]+=AA;b[inds]+=bb
                scores+=s;errors+=e;guards.append(g);penalty.append(pen)
            mean=np.mean(scores)*100;weak=min(scores)*100
            summary[who(h)]=np.round([mean,weak,np.mean(errors),max(guards),np.mean(penalty)],4).tolist()
            quality+=mean+weak*(.195 if getattr(self,"round",0) else .085)-.13*np.mean(errors)-(.00011 if getattr(self,'round',0) else .0007)*max(guards)**2-.018*np.mean(penalty)
        quality-=self.added(x,A,b)
        r=dict(step=step,summary=summary,quality=round(float(quality),5),extra=getattr(self,"extra",None))
        log.append(r)
        print(step,round(time.monotonic()-start,2),summary,'quality',r['quality'],flush=True)
        if step>0 and quality>best:
            best=quality;save(dest/'controls.json',dict(**self.v.pack(x),fit=r))
        save(dest/'iterations.json',log)
        if step==count or (step>=(10 if getattr(self,"round",0)==3 else 6) and abs(log[-1]['quality']-log[-3]['quality'])<.026):break
        z=update(x,self.v.limits,A,b,(.045 if step<4 else .018) if getattr(self,"round",0)==3 else .105 if step<4 else .05,1.20)
        x+=.88*z
    preflight(self.root,read(dest/'controls.json'),dest,False)
if __name__=='__main__':
    Fit(sys.argv[1]).fit(sys.argv[2],sys.argv[3] if len(sys.argv)>3 else None)
