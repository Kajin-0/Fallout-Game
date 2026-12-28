"""Bounded multi-view contour alignment for a single pose and symmetric rest
mesh. Sums normal equations over *all* available training directions. Regularizes
dimensions and angles, never moves a camera or adjusts a bone length.
"""
from lens import *
from morphology import components
from scipy.spatial import cKDTree
from scipy.optimize import lsq_linear
import time
def edges(m,border=None,sigma=1.32):
 y0,x0=np.where(m[:,:-1]!=m[:,1:])
 y1,x1=np.where(m[:-1]!=m[1:])
 p=np.stack([np.r_[x0+1,x1+.5],np.r_[y0+.5,y1+1]],axis=1)
 x=np.r_[x0+~m[y0,x0],x1]
 y=np.r_[y0,y1+~m[y1,x1]]
 if border is not None:
    keep=border[y,x]
    p=p[keep];x=x[keep];y=y[keep]
 gy,gx=np.gradient(nd.gaussian_filter(m.astype('f4'),sigma))
 n=-np.stack([gx[y,x],gy[y,x]],axis=1)
 n/=np.maximum(1e-8,np.linalg.norm(n,axis=1)[:,None])
 return p,n,y,x
def correspond(pts,normal,Q,N,scale,reverse=.61):
 # Symmetric truncated point-to-plane ICP in each camera, at pixel edges.
 dist,idx=cKDTree(Q).query(pts)
 j=np.arange(len(pts))
 rd,ri=cKDTree(pts).query(Q)
 i=np.r_[j,ri];k=np.r_[idx,np.arange(len(ri))]
 distance=np.r_[dist,rd]/scale
 diff=(Q[k]-pts[i])/scale
 n=normal[i];ref=N[k]
 agree=np.sum(n*ref,axis=1)
 b=np.sum(diff*n,axis=1)
 w=(.20+.80*np.clip(agree,0,1))*(1+(distance/3.75)**2)**(-.49)
 w*=np.r_[np.ones(len(j)),np.ones(len(ri))*reverse]
 w[distance>13]=0
 return i,n,b,w/scale/(1.+reverse)
def crop_mask(name,d,shape,sc):
 allow=np.ones(shape,bool)
 for x,y,r,b in read(R/'data/checks.json')[name]['boxes'].get(d,[]):
    allow[y*sc:b*sc,x*sc:r*sc]=False
 return allow
def parameterization(name):
 pose=read(R/('data/'+name+'.json'))
 # value of one standard deviation for each control, and hard limits.
 varied={'height':(.009,.934,.970),'advance':(.012,-.032,.032),'lean':(1.12,-2.8,2.8),'nod':(2.85,-4.5,6)}
 mirrored={'arm':3.3,'bend':4.,'out':2.8,'in':3.5,'turn':6,'shrug':2.75,'reach':3.25,'adduct':6.,'palm':7.,'pronate':12.,'knee':7.,'toe':5.,'stance':.011,'stride':.012}
 if name=='suit':
    varied['height']=(.008,.954,.984)
    mirrored.update(shell=3.,travel=.011,mount=3.)
 for key,std in mirrored.items():
    u=pose.setdefault(key+'R',{'adduct':4,'palm':-3}.get(key,0.))
    pose.setdefault(key+'L',-u if key=='toe' else u)
    varied['@'+key]=std,u-std*2.5,u+std*2.5
 # A relaxed stance need not distribute weight exactly equally, but
 # the skeleton, widths and regional sculpt remain bilateral.
 varied.update(side=(.007,-.014,.014),tilt=(.6,-1.4,1.4),gaze=(1.9,-4,4),twist=(.9,-2.25,2.25),hips=(1.4,-3.1,3.1))
 for n in ['arm','out','in','bend','toe','stance','stride','knee','palm','pronate']:
    sd,lo,hi=varied.pop('@'+n)
    for side in 'RL':
        sign=-1 if n=='toe' and side=='L' else 1
        varied[n+side]=(sd,min(sign*lo,sign*hi),max(sign*lo,sign*hi))
 return pose,varied
def pattern(pose,P):
 def rows(name):
    if name.startswith('@'):
        u=name[1:];return {u+'R':1,u+'L':-1 if u=='toe' else 1}
    return {name:1}
 pattern=[rows(k) for k in P]
 def evaluate(theta):
    c=pose.copy()
    for value,items,(sigma,_,_) in zip(theta,pattern,P.values()):
        for n,s in items.items():c[n]=float(c[n]+s*value*sigma)
    return c
 limits=np.array([[(q-pose[next(iter(d))])/sigma for q in [lo,hi]] for d,(sigma,lo,hi) in zip(pattern,P.values())])
 return evaluate,limits
def dmats(theta,controls,bones,dt=.001):
 pose=controls(theta);m,*_,diag=bones.solve(pose);d=[];constraint=[]
 for e in np.eye(len(theta))*dt:
    p=controls(theta+e)
    md,*_,dg=bones.solve(p)
    d.append((md-m)/dt)
    constraint.append([(dg[n]-a)/dt for n,a in diag.items()])
 return m,np.array(d),np.array(list(diag.values())),np.array(constraint).T
def visible(model,ref,allow,d,m,scale):
 t,uv,z=model.snap(d,m)
 a=t>=0
 p,n,y,x=edges(a,allow,scale*.72)
 idx,b,e,w=correspond(p,n,*ref,scale)
 # A sample can be hit by multiple target rays. Aggregate repeated
 # equations before pulling the Jacobian back into articulated space.
 sw=np.bincount(idx,w,minlength=len(p));se=np.bincount(idx,w*e,minlength=len(p))
 good=sw>0;w=sw[good];err=se[good]/w
 y=y[good];x=x[good]
 r,s=uv[y,x].T
 st=np.stack([1-r-s,r,s],axis=1)
 return model.f[t[y,x]],st,n[good]@matrix(d,model.spec)[:2,:3],err,w,a
def derivatives(verts,ids,st,ng,m,dm,fields=None):
 # 3 visible vertices per sample, up to two bone weights per vertex.
 v=verts[ids];a=v[:,:,3].astype(int);b=v[:,:,4].astype(int)
 wa=v[:,:,5]*st;wb=st-wa
 pts=np.concatenate([v[:,:,:3],np.ones((*a.shape,1))],axis=2)
 A=np.zeros((len(st),len(m),4))
 ii=np.arange(len(A))[:,None]
 np.add.at(A,(ii,a),wa[:,:,None]*pts)
 np.add.at(A,(ii,b),wb[:,:,None]*pts)
 J=(A.reshape(len(A),-1)@dm.transpose(1,3,0,2).reshape(len(m)*4,-1)).reshape(len(A),len(dm),3)
 J=np.einsum('nko,no->nk',J,ng)
 if fields is not None:
    grad=np.einsum('ni,nqij->nqj',ng,(wa[:,:,None,None]*m[a]+wb[:,:,None,None]*m[b])[:,:,:,:3])
    J=np.hstack([J,np.einsum('nqx,nqxk->nk',grad,fields[ids])])
 return J
def linear(J,y,w,prior,damp,x,bounds,dt=1.12):
 # The small, regularized system is equivalent to a larger augmented
 # least-squares solve. Bound the step and feasible sculpt dimensions.
 W=J.T*w
 H=W@J
 r=W@y-prior*x
 H+=np.diag(prior+damp*(np.diag(H)+8))
 A=np.linalg.cholesky(H)
 v=np.linalg.solve(A,r)
 lo,hi=bounds.T-x
 answer=lsq_linear(A.T,v,bounds=(np.maximum(lo,-dt),np.minimum(hi,dt)),tol=1e-8)
 return answer.x
def marker_equations(model,d,m,dm,F,allow,scale):
    r='R' if d in dirs[:3] else 'L'
    pick={'ankle':('Hindfoot.'+r+' | Ankle • pivot',.115,0),
        'elbow':('Vambrace.'+r+' | Elbow hub',.095,0),
        'wrist':('Vambrace.'+r+' | Wrist • outer rim',None,0),
        'fan':('Backplate | Fan • hub',None,0)}
    if d in ['SE','SW']:pick['knee']=('Greave.'+r+' | Patella • facet',None,0)
    elif d in ['E','W']:pick['knee']=('Greave.'+r+' | Hinge • axle',.112,0)
    want=read(R/'data/registered/observed.json')[d]['suit']['marks']
    cam=matrix(d,model.spec)
    J=[];y=[];W=[]
    for key,(name,threshold,_) in pick.items():
        if key not in want:continue
        p=np.array(want[key])
        if not allow[p[1]*scale,p[0]*scale]:continue
        for obj,a,b,_,role in model.tags:
            if obj!=name and not obj.startswith(name+'.0'):continue
            if threshold and np.mean(abs(model.v[a:b,0]))-model.bones.rest[('foot' if key=='ankle' else 'arm' if key=='elbow' else 'shin')+'.R'][0]<threshold:continue
            ids=np.arange(a,b)
            if len(ids)<3:continue
            ids=ids[::max(1,len(ids)//10)]
            pos=skin(model.v[ids],m)
            dist=p-(cam[:2,:3]@np.mean(pos,0)+cam[:2,3])
            for axis in range(2):
                j=derivatives(model.v,np.repeat(ids[:,None],3,axis=1),np.ones((len(ids),3))/3,
                    np.tile(cam[axis,:3],(len(ids),1)),m,dm,F)
                J.append(np.mean(j,0));y.append(dist[axis]);W.append(10.5)
            break
    if J:return np.stack(J),np.array(y),np.array(W)

def sculpt(root,name,out,cap=14,start=None):
 out.mkdir(exist_ok=True,parents=True)
 sc=2
 model=Look(root,name,factor=sc)
 pose,P=parameterization(name)
 controls,B=pattern(pose,P)
 k=len(B);bones=model.bones;v=model.v.copy()
 fields=dict(components(name,v,model.tags,bones))
 attrs=list(fields);F=np.stack(list(fields.values()),axis=-1);del fields
 n=F.shape[-1];bounds=np.vstack([B,np.tile([[-2.12,2.12]],(n,1))])
 prior=np.r_[np.full(k,36.),np.full(n,31.)]
 if name=='human':
    for i,key in enumerate(attrs,k):
        if key.endswith(('Flare','Twist','Line','Profile')):
            bounds[i]=(-.60,.60);prior[i]=136
        if key in {'toeBox','quadSagittal','capSize','seatGirth'}:
            bounds[i]=(-1.35,1.35);prior[i]=61
    # Protect extension and the orientation of the anatomical knee.
    for i,key in enumerate(P):
        if key.startswith('knee'):bounds[i,0]=(3-pose[key])/P[key][0]
 if name=='suit':
    for i,key in enumerate(P):
        sd=P[key][0]
        if key.startswith('in'):bounds[i,1]=.0
        if key.startswith('out'):bounds[i,1]=(43.-pose[key])/sd
        if key.startswith('knee'):bounds[i,0]=(2.-pose[key])/sd
        if key.startswith('adduct'):bounds[i,1]=(18.-pose[key[1:]+'R'])/sd
    for i,key in enumerate(attrs,k):
        if key in {'temples','span','forehead','proximalDepth','distalDepth','proximalWidth','wristRadius'}:bounds[i,0]=-.5
        if key in {'crown','muzzle','elbowBack','hip','bowl','sleeve','shoulderCup'}:bounds[i]=(-1.34,1.34)
        if key.endswith('Outer'):bounds[i]=(-1.52,1.52)
        if key in ['sleeve','girth','elbowRadius','shoulderCup','forearmDepth','rotator','hem','scallopDepth','jointRim','ankleDisc','wristMass']:
            bounds[i]=(-1.4,1.4)
        if key in ['headset','muzzle','crown','headset','bowl','wristRadius','crown','girth','bosom']:
            bounds[i]=(-.92,1.16)
        if key in ['rotator','scallopOuter']:bounds[i]=(-1.56,1.52)
        if key in ['medialThigh','innerThigh','deltoid','outerCalf','rockerSweep','heelSwing','tibialMid','longHead','rollElbow','ankleBell','toeRise','archCenter']:
            bounds[i]=(-1.2,1.2)
        if key in ['wristRadius','elbowRadius','distalWidth','girth','shoulderCup','scallopWidth']:bounds[i,0]=-.44
        if key in ['crown','shoulderCup','rollElbow','wristMass','elbowMass','sleeve','elbowBack']:bounds[i,1]=1.85
    # Allow additional rotation of the turned visor and cuff, but keep the
    # gallery of symmetric guard surfaces.
    prior[k:]*=.53
 x=np.zeros(k+n)
 ref={};allow={};target={}
 for d in dirs:
    m=np.repeat(np.repeat(model.targets[d],sc,0),sc,1)
    target[d]=m
    mask=allow[d]=crop_mask(name,d,m.shape,sc)
    ref[d]=edges(m,mask,sc*.69)[:2]
 history=[]
 if start is not None:
    old=read(start)
    for i,(key,(sd,lo,hi)) in enumerate(P.items()):
        tag=key[1:]+'R' if key.startswith('@') else key
        x[i]=(old['pose'].get(tag,pose[tag])-pose[tag])/sd
    x[k:]=[old['sculpt'].get(key,0) for key in attrs]
 x=np.clip(x,bounds[:,0],bounds[:,1])
 for step in range(cap+1):
    m,dm,r,dr=dmats(x[:k],controls,bones)
    model.v[:,:3]=v[:,:3]+F@x[k:]
    A=[];C=[];E=[];ious=[]
    for d in dirs:
        ids,st,ng,e,w,pred=visible(model,ref[d],allow[d],d,m,sc)
        A.append(derivatives(model.v,ids,st,ng,m,dm,F))
        C.append(e);E.append(w)
        if name=='suit':
            g=marker_equations(model,d,m,dm,F,allow[d],sc)
            if g is not None:
                Aj,Cj,Wj=g;A.append(Aj);C.append(Cj);E.append(Wj)
        ious.append(float((allow[d]&pred&target[d]).sum()/(allow[d]&(pred|target[d])).sum()))
    c=controls(x[:k])
    J=np.vstack(A);e=np.concatenate(C);w=np.concatenate(E)
    fit=dict(pose=c,sculpt=dict(zip(attrs,x[k:].round(6).tolist())))
    history.append(dict(step=step,mean=round(np.mean(ious)*100.,4),reproj=round(float(np.average(abs(e),weights=w)),4),reach=r.tolist(),**fit))
    print(step,'train',history[-1]['mean'],'residual',history[-1]['reproj'],'reach',r.round(6),'norm',np.linalg.norm(x).round(3),flush=True)
    if step==cap or (step>=5 and abs(history[-3]['mean']-history[-1]['mean'])<.014):break
    if np.any(r>1e-7):
        J=np.vstack([J,np.column_stack([dr,np.zeros((len(r),n))])])
        e=np.r_[e,-r];w=np.r_[w,np.ones(len(r))*4.e8]
    x+=linear(J,e,w,prior,.11,x,bounds)*.86
 best=max((q for q in history if max(q['reach'])<.00006),key=lambda q:q['mean']-.28*q['reproj'])
 save(out/'recipe.json',best);save(out/'convergence.json',history)
 print('selected',best['step'],best['mean'])
 print({n:round(u,4) for n,u in best['pose'].items() if not n.endswith('L')})
 print({n:round(u,2) for n,u in best['sculpt'].items() if abs(u)>.36})
if __name__=='__main__':sculpt(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]),start=sys.argv[4] if len(sys.argv)>4 else None)
