"""R14 Vault only. Local fields in millimetres on the dressed R9 bind mesh."""
import numpy as np
def ease(x):
 x=np.clip(x,0,1)
 return x*x*(3-2*x)
def bell(x):
 return np.exp(-x*x)
def fit(v,w,f):
 x,y,z=v.T.astype(float)*1000
 a=np.abs(x)
 near=ease((z-536)/114)*ease((1046-z)/72)*ease((273-a)/37)
 # Spread the high shelf of the seat down the hamstring. A shallow
 # central valley and two separate lobes soften the back yoke.
 rear=ease((-y-4)/104)
 seat=rear*(16*bell((z-966)/63)-16*bell((z-848)/89)-6*bell((z-729)/97))
 seat*=bell(a/172)
 seat+=rear*bell((z-928)/85)*(7*bell(a/35)-7*bell((a-100)/55))
 # Shape a low fabric bridge. Let the quadriceps lead, tapering back
 # in above the kneecap with the inner head slightly lower.
 mid=bell(a/93)*bell((z-869)/109)
 dz=-10*mid-6*rear*bell((z-915)/78)
 dy=seat+15*mid*ease((y+9)/60)
 dy+=ease((y-29)/71)*(9*bell((a-160)/65)*bell((z-732)/120)+6*bell((a-118)/52)*bell((z-635)/64))
 dx=10*bell((a-210)/56)*bell((z-843)/133)+6*bell((a-228)/48)*bell((z-675)/96)
 dx+=4*bell((a-42)/46)*bell((z-784)/83)
 # Ease the inside seam where the descending thighs pass in gait.
 dx+=10.5*bell((a-39)/56)*bell((z-765)/78)*bell(y/86)
 # Reduce fold depth in the front rise and underneath the seat.
 panel=.29*bell(a/102)*bell((z-888)/74)*ease(y/62)
 saddle=.32*bell(a/139)*bell((z-883)/68)*ease(-y/82)
 dy+=panel*(108-y-dy)-saddle*(119+y+dy)
 shape=np.stack((np.tanh(x/23)*dx,dy,dz),1)*(.001*near[:,None])
 # Preserve the sub-millimetre altitude of nearly collinear triangles.
 # Evaluate displacement on their longest edge instead of bending the midpoint.
 for i,j,k in ((0,1,2),(1,2,0),(2,0,1)):
  l,m,r=f[:,[i,j,k]].T
  e=v[r]-v[l];u=v[m]-v[l]
  t=(e*u).sum(1)/np.maximum((e*e).sum(1),1e-12)
  thin=(np.linalg.norm(e,axis=1)>.012)&(t>.2)&(t<.8)&(np.linalg.norm(u-e*t[:,None],axis=1)<.00087)&(near[f].min(1)>.99)
  s=t[thin,None]
  shape[m[thin]]=shape[l[thin]]*(1-s)+shape[r[thin]]*s
 # Keep the saddle on the pelvis while letting the lateral folds
 # follow hip flexion. Restrict transfers to pelvis and ipsilateral thigh.
 out=w.copy()
 for sign,thigh in [(1,12),(-1,16)]:
  total=w[:,0]+w[:,thigh]
  blend=near*ease(sign*x/33)*bell((z-888)/70)
  target=ease((z-805+23*bell(a/57))/149)
  out[:,0]+=.20*blend*(total*target-w[:,0])
  saddle=near*ease(sign*x/14)*bell((z-824)/53)*bell(a/57)*bell(y/80)
  out[:,0]+=.29*np.maximum(saddle-.00001,0)*w[:,thigh]
  out[:,thigh]=w[:,thigh]-(out[:,0]-w[:,0])*(sign*x>0)
 out=np.maximum(out,0)
 return np.ascontiguousarray(v+shape,'f'),np.ascontiguousarray(out,'f')
