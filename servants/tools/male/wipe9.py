"""Vault shoulder and wipe. All pose inputs are in character space."""
import numpy as np
from scipy.sparse import csr_matrix,diags
from scipy.sparse.csgraph import dijkstra
from scipy.sparse.linalg import spsolve

def ease(t):
 t=np.clip(t,0,1)
 return t*t*(3-2*t)

def weights(v,w,tri):
 # Identify the sleeve by geodesic distance to a ring of forearm vertices.
 # Propagate Dirichlet boundaries on the surface, so that the narrow gap
 # between sleeve and flank cannot leak spine weights into the elbow.
 a,y,z=v.T;a=-a
 u=tri.ravel();b=np.roll(tri,1,1).ravel()
 length=np.maximum(.001,np.linalg.norm(v[u]-v[b],axis=1))
 graph=csr_matrix((length,(u,b)),(len(v),len(v)))
 d=dijkstra(graph,directed=False,indices=np.flatnonzero((a>.30)&(abs(z-1.07)<.03)),min_only=True)
 sleeve=(z>0.85)&(d<.202)&(a>.195)&(z<1.325)
 domain=(a>.105)&(z>1.197)&(z<1.556)
 # Lock cloth on the spine and shoulder seam. Smooth the blend into the
 # clavicle on both surfaces of the deltoid cap.
 reach=ease((z-1.282)/.221)
 score=ease((a-.157-.061*reach)/.129)
 start=np.where(sleeve,1.,score)
 unknown=domain&~sleeve
 A=csr_matrix((1./length,(u,b)),shape=graph.shape)
 W=A+A.T;L=diags(np.asarray(W.sum(axis=1)).ravel())-W
 stiff=np.where(z>1.375,12.,2.)
 start[unknown]=spsolve((L+diags(stiff)).tocsr()[unknown][:,unknown],
                      (stiff*start-L@(start*(~unknown)))[unknown])
 alpha=ease(start)
 # The forearm is governed by longitudinal distance, independently of
 # the original cross weighting. Narrow blend centred on the elbow axis.
 fore=ease((1.261-z+.32*(a-.323)-.17*(y+.113))/.121)
 inner=ease((a-.097)/.032)*ease((1.569-z)/.055)
 use=(domain|sleeve|((a>.236)&(z>0.84)&(z<=1.206)&(w[:,9:11].sum(1)>.15)))
 mix=np.where(use,inner,0.)
 alpha=np.where(sleeve | ((a>.236)&(z<=1.206)),1.,alpha)
 clav=ease((a-.106)/.14)*ease((z-1.251)/.18)
 out=np.zeros_like(w)
 out[:,1]=(1-alpha)*(1-clav)
 out[:,8]=(1-alpha)*clav
 out[:,9]=alpha*(1-fore)
 out[:,10]=alpha*fore
 w=w+(out-w)*mix[:,None]
 w=np.clip(w,0,1).astype('f')
 return w/w.sum(axis=1)[:,None]


def pose(q,i):
 from rig import A,rot,hands,unit
 from arms import attach
 u=i%10
 nod=[0,6,14,18,20,20,17,9,4,1][u]
 turn=[0,-2,6,3,0,-3,-6,-6,-3,-1][u]
 q.body(lean=1.72+.216*nod,look=.5-nod,yaw=turn-.7*(1-nod/20),roll=-1.6*(1-nod/20))
 q.d[3]=rot(1.0-nod-.28*(1.72+.216*nod),0,[0,4,12,16,19,20,21,13,5,2][u])
 if not u:
  q.hand(9,[-.340,-.075,.831],pole=q.p[9]+[-.51,-.55,-.72])
  q.mount(9,hands.frame(unit(q.p[11]-q.p[10]) + [.065,.088,0],[1.,-.41,-.09]),'loose')
 else:
  # Calibrated centre of the elbow and the direction to the distal cuff.
  # Keep both segment lengths exact. Sweep laterally through keys 2–6.
  elbow,wrist,tilt,roll=[
   None,([-320,234,1298],[-128,448,1260],-9,38),
   ([-205,236,1632],[77,263,1663],4,41),
   ([-245,247,1638],[33,285,1668],6,40),
   ([-296,241,1642],[-16,300,1672],5,38),
   ([-339,232,1637],[-66,291,1669],6,37),
   ([-380,227,1626],[-108,267,1661],7,34),
   ([-285,307,1418],[-55,432,1492],4,36),
   ([-277,180,1157],[-237,414,1063],-7,24),
   ([-317,34,1180],[-309,137,953],-6,12)][u]
  lift=[0,1,3,4,4,5,5,3,1,0][u]
  lead=[0,5,4,2,0,1,4,11,7,2][u]
  q.d[8]=rot(0,lift,-lead)@q.d[1];q.chain(8,9)
  q.p[10]=q.p[9]+q.L[9]*unit(A(elbow)*.001-q.p[9])
  delta=A(wrist)-A(elbow)
  if 2<=u<=6:
   delta[2]-=11
   delta[1]-=[10,18,25,21,-7][u-2]
  fore=unit(delta);q.p[11]=q.p[10]+fore*q.L[10]
  distal=unit(fore+A([0.,.005,(-.111 if 2<=u<=6 else tilt*.002)]))
  # A transported palm normal, from the rising hand through pronation.
  base=unit([fore[1],-fore[0],0])
  normal=hands.roll(base,distal,np.deg2rad(roll+([47,47,46,43,41][u-2] if 2<=u<=6 else 0)))
  q.mount(9,hands.frame(distal,normal),'wipe' if u<9 else 'loose')
 pitch=[-86.2,-82,-78,-74,-72,-73,-76,-81,-84,-86][u]
 g=A([.318,-.092,.846])+A([.003,.003,.0005])*nod
 attach(q,'pistol',g,pitch,0,side=q.p[5]+[.70,-.69,-.84],bank=2.14*(1-nod/25))

def roll_arm(q,u):
 # Keep the forearm rotation in the same hemisphere throughout the wipe.
 from rig import unit,hands,align,A,rot
 a,b,c=q.p[9:12];upper=unit(b-a);fore=unit(c-b)
 ref=hands.frame(q.home[10]-q.home[9],[1,0,0])
 neutral=align(unit(A([-.51,0.,-1.])),upper)@unit(A([1.,0.,-.51]))
 lat=hands.roll(neutral,upper,np.deg2rad([0,28,31,24,17,8,-2,16,7,-3][u]))
 q.d[9]=hands.frame(upper,lat)@ref.T
 ref=hands.frame(q.home[11]-q.home[10],[1,0,0])
 x=align(upper,fore)@lat
 radial=q.frames[9][:,0]
 # Turn the radius as a continuous part of the cross-body reach.
 q.d[10]=hands.frame(fore,.24*x+.76*radial)@ref.T


class Sleeve:
 """Local differential blend. Integrate rotated rest edges through the cap
 and elbow, holding the ribcage, upper sleeve core and cuff in place."""
 def __init__(self,q):
  from scipy.sparse.linalg import splu
  x,y,z=q.basis.T
  free=(x<-.104)&(z>1.035)&(z<1.551)
  self.ids=np.flatnonzero(free)
  u=q.faces.ravel();v=np.roll(q.faces,1,1).ravel()
  active=free[u]|free[v];u=u[active];v=v[active]
  self.a=u;self.b=v
  self.e=q.v[u]-q.v[v]
  # Downweight long links. Short edges near the axilla need the most protection.
  scale=.01/np.maximum(.0025,np.linalg.norm(self.e,axis=1).astype(float))
  A=csr_matrix((scale,(u,v)),shape=(len(x),len(x)))
  W=A+A.T
  L=diags(np.asarray(W.sum(axis=1)).ravel())-W
  core=np.max(q.w[:,8:11],axis=1)
  end=np.maximum(ease((x+.22)/.105),ease((1.196-z)/.155))
  anchor=.0012+1.8*end**3+.038*ease((core-.78)/.22)**2
  self.solve=splu((L+diags(anchor)).tocsc()[self.ids][:,self.ids]).solve
  self.scale=scale
  self.n=len(x)
 def correct(self,q,pos,t):
  from scipy.spatial.transform import Rotation
  a,b,e=self.a,self.b,self.e
  quat=Rotation.from_matrix(t[:,:3,:3]).as_quat()
  if quat[8]@quat[1]<0:quat[8]*=-1
  for j in [9,10]:
   if quat[j]@quat[j-1]<0:quat[j]*=-1
  mean=q.w@quat
  turn=Rotation.from_quat(mean[a]+mean[b])
  err=turn.apply(e)-(pos[a]-pos[b])
  target=(err*self.scale[:,None]).T
  rhs=np.stack([np.bincount(a,u,self.n)-np.bincount(b,u,self.n) for u in target],axis=1)
  pos[self.ids]+=self.solve(rhs[self.ids])
  return pos

def deform(q,pos,t):
 if not hasattr(q,'sleeve'):q.sleeve=Sleeve(q)
 return q.sleeve.correct(q,pos,t)
