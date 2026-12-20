"""Local garment bridge on top of the R14 fitted Vault bind surface."""
import numpy as np
from r14.lower import ease,bell

def refine(v,w,f):
 x,y,z=v.T.astype(float)*1000
 a=np.abs(x)
 zone=ease((z-735)/85)*ease((1030-z)/90)*ease((177-a)/86)
 # Lift the fold origin without pulling on the waistband or seat.
 rise=zone*bell(x/68)*bell((z-823)/67)*ease((y+16)/59)
 dz=27*rise
 # Re-distribute the narrow seam ridges over the convex front panel.
 # Profile radii diminish smoothly toward the inseam.
 shape=zone*ease((y+28)/103)*np.exp(-((z-884)/81)**4)
 target=111+14*bell(a/55)*np.tanh((z-914)/50)-27*bell(a/60)*ease((897-z)/94)
 dy=.825*shape*(target-y)
 dy*=1-.71*ease((872-z)/53)*ease((92-y)/35)
 d=np.stack((0*x,dy,dz),1)*.001
 # Protect almost collinear facets by interpolating their edge displacement.
 for u,b,c in [(0,1,2),(1,2,0),(2,0,1)]:
  i,j,k=f[:,[u,b,c]].T
  e=v[k]-v[i];r=v[j]-v[i]
  t=(e*r).sum(1)/np.maximum(1e-12,(e*e).sum(1))
  sel=(t>.1)&(t<.9)&(zone[f].min(1)>.15)&(np.linalg.norm(e,axis=1)>.01)&(np.linalg.norm(r-t[:,None]*e,axis=1)<.001)
  d[j[sel]]=d[i[sel]]+(d[k[sel]]-d[i[sel]])*t[sel,None]
 # Anchor the shared panel to the pelvis, keeping both thigh ratios.
 out=w.copy()
 support=zone*bell(a/61)*bell((z-855)/50)*ease((y+60)/90)
 for j in (12,16):
  transfer=.42*support*w[:,j]
  out[:,j]-=transfer
  out[:,0]+=transfer
 return (v+d).astype('f'),out

def cloth(x,y,z):
 return ease((y+7)/91)*bell(x/89)*bell((z-886)/81)*ease((1020-z)/50)*ease((z-733)/68)*ease((183-abs(x))/57)
