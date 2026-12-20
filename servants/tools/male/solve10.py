"""Joint fit against six simultaneous external contours, regularized to the authored gait."""
from fit10 import *
from bake import lib,ptr
from scipy.spatial import cKDTree
def contours(m):
 y,x=np.where(m&~ndimage.binary_erosion(m))
 return np.stack([x,y],axis=1)
def points(q):
 x=hands.combine(q)
 return np.vstack([q.skin(),x[0]]), np.vstack([q.faces,x[1]+len(q.v)]).astype('i')
def residual(q,i,s):
 joint_pose(q,i,'free',s)
 v,T=points(q)
 # Centre the bone chain on the source waist landmark, without any
 # row-specific scale or residual registration parameters.
 w=np.ascontiguousarray((v-[0,.028,.108])*.75+[0,0,335/(360*np.cos(e))],'f')
 pairs=[]
 for d in range(6):
  ref,at=read()[d,i];src=contours(A(ref)[:,:,3]>127)-at+[0,1]
  # Discretize the surface at 270 px/m with the production view matrix.
  ids=np.full((720,744),-1,'i')
  lib.labels(ptr(w),len(w),ptr(T),len(T),ptr(cams),d,ptr(ids),744)
  p=contours(ids>=0)
  assert p[:,1].min()>0 and p[:,1].max()<719
  idx=ids[p[:,1],p[:,0]]
  curr=(p-[372,309])/2.25
  hit=T[idx,0]
  # Symmetric closest features, excluding very distant components.
  err,match=cKDTree(src).query(curr)
  _,inv=cKDTree(curr).query(src)
  a=np.r_[np.arange(len(hit))[::3],inv]
  b=np.r_[match[::3],np.arange(len(src))]
  diff=src[b]-curr[a]
  weight=1/np.sqrt(1+(np.linalg.norm(diff,axis=1)/12)**2)
  pairs.append((d,hit[a],diff,weight))
 # Numerical bone derivatives. Apply the skin matrices only to active points.
 ids,imap=np.unique(np.concatenate([a[1] for a in pairs]),return_inverse=True)
 ns=len(s)
 basev=v[ids];k=ids<len(q.v);t=ids[k]
 P=np.empty((ns,len(ids),3))
 for j,inc in enumerate(sigma*.02):
  new=s.copy();new[j]+=inc
  joint_pose(q,i,'free',new)
  L=(q.w[t]@(q.matrices()@q.bind)[:,:3].reshape(20,12)).reshape(-1,3,4)
  P[j,k]=(L[:,:,:3]@q.v[t,:,None])[:,:,0]+L[:,:,3]
  P[j,~k]=hands.combine(q)[0][ids[~k]-len(q.v)]
 deriv=(P-basev[None])/.02
 Aeq=[];Beq=[];n=0
 for d,hit,diff,weight in pairs:
  ix=imap[n:n+len(hit)];n+=len(hit)
  D=(deriv[:,ix]@project[d].T)*ppm
  Aeq.append((D*weight[None,:,None]).reshape(ns,-1))
  Beq.append((diff*weight[:,None]).ravel())
 a=np.concatenate(Aeq,axis=1);b=np.concatenate(Beq)
 return a@a.T,a@b
sigma=A([4,8,4,6]+[5,7,10,.026,.026,12,14,.037,.055]*2)
def solve():
 q=Rig('Vault')
 target=A([base(t) for t in range(10)])
 delta=np.zeros_like(target)
 for iteration in range(9):
  H=[];B=[]
  for i,s in enumerate(target+delta*sigma):
   h,b=residual(q,i,s);H.append(h);B.append(b)
  from scipy.linalg import block_diag
  reg=np.eye(10)*220+np.diff(np.eye(11)[:,:10],axis=0).T@np.diff(np.eye(11)[:,:10],axis=0)*230
  reg[0,-1]=reg[-1,0]=-230;reg[0,0]+=230
  reg=np.kron(reg,np.eye(len(sigma)))
  step=np.linalg.solve(block_diag(*H)+reg,np.concatenate(B)-reg@delta.ravel())
  delta+=.89*step.reshape(delta.shape)
  delta=np.clip(delta,-1.65,1.65)
  for i in range(10):
   for j in [4,13]:
    u=(i+(5 if j==13 else 0))%10
    if u in [0,1,2,9]:
     delta[i,j+2:j+5]=0
     delta[i,j:j+2]=np.clip(delta[i,j:j+2],-.5,.5)
  print(iteration, np.linalg.norm(step),flush=True)
  (O/'fit.json').write_text(json.dumps(np.round(target+delta*sigma,5).tolist()))
if __name__=='__main__':solve()
