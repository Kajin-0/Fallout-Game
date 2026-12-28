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
