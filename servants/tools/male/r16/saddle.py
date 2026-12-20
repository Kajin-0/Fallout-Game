"""Fair the compressed central weld, then diffuse the two thigh influences.
Inputs are the R15 dressed bind vertices. No camera or per-action offsets.
"""
import numpy as np
from r14.lower import ease,bell

def fit(v,w,f,iterations=68,sw=.96,gain=.97,vertical=210):
 x,y,z=v.T.astype(float)*1000
 a=abs(x)
 saddle=ease((z-768)/62)*ease((1010-z)/48)
 # Relax the narrow rolled-under strip through its actual one-ring
 # neighbours. Keep the piping and the back and side contours anchored.
 mid=saddle*ease((52-a)/39)
 mid*=.28+.72*ease((138-abs(y))/37)
 # The material near both femurs needs a wider transition than the weld.
 field=ease((z-764)/75)*ease((1044-z)/77)*ease((147-a)/82)
 i=f.ravel();j=np.roll(f,1,axis=1).ravel()
 keep=(field[i]+mid[i])>0
 ids,ii=np.unique(i[keep],return_inverse=True);j=j[keep]
 den=np.bincount(ii)[:,None]
 u=v.copy();s=w.copy()
 def heat(q,k):
  near=np.stack([np.bincount(ii,weights=c[j]) for c in q.T],1)/den
  q[ids]+=(near-q[ids])*k[ids,None]
 for step in range(iterations):heat(u,.56*mid)
 # The old weld doubles back under the fly. Restore the outward
 # cloth tension lost to averaging without widening the legs.
 X,Y,Z=u.T.astype(float)*1000
 span=ease((Z-818)/61)*ease((1010-Z)/53)*ease((78-abs(X))/59)
 u[:,1]+=.001*span*ease((Y+2)/85)*.70*(115-Y)
 # Lift only the underside of the bridge, leaving the seat below the yoke.
 u[:,2]+=.015*ease((Z-771)/54)*ease((947-Z)/85)*bell(X/62)*ease((Y+78)/80)
 # Preserve the rounded inside of each thigh during alternating flexion.
 # A smooth blend gives the joined strip a shared elastic response.
 core=np.stack([w[:,0],w[:,12],w[:,16]],1).astype(float)
 for step in range(28):heat(core,.69*field)
 residual=w[:,[0,12,16]].sum(1)
 core*= (residual/np.maximum(1e-8,core.sum(1)))[:,None]
 diffuse=sw*field[:,None]
 s[:,[0,12,16]]+=diffuse*(core-s[:,[0,12,16]])
 # Evaluate the new centre line in the faired garment rather than
 # inheriting the steep gradients across formerly folded triangles.
 xx,yy,zz=u.T*1000
 anchor=ease((zz-755)/72)*ease((1034-zz)/77)*ease((124-abs(xx))/89)
 alpha=anchor*gain
 total=s[:,[0,12,16]].sum(1)
 legs=total*ease((921-zz+19*ease(abs(xx)/92))/vertical)
 right=ease(.5+xx/160)
 target=np.stack([total-legs,legs*right,legs*(1-right)],1)
 s[:,[0,12,16]]+=alpha[:,None]*(target-s[:,[0,12,16]])
 return u,s
