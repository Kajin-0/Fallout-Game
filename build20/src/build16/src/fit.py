import numpy as np, scipy.sparse as sp,json
from scipy.ndimage import gaussian_filter1d
vault=np.load('art/Vault.npz')['p']
mesh=np.load('art/Leather.npz');p=mesh['p'];w=mesh['w'];e=mesh['e']
old=p.copy()
x,y,z=p.T
def smooth(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def gauss(v,a,b):return np.exp(-((v-a)/b)**2)
# Sample the anterior surface of the Vault undersuit as the non-penetration envelope.
heights=np.arange(1.15,1.531,.0125)
def front(v):
 t=np.abs(v[:,0]);u=v[:,2]
 return gaussian_filter1d([np.percentile(v[(np.abs(u-h)<.013)&(t>.04)&(t<.125),1],98) for h in heights],1.1)
gap=np.interp(z,heights,np.maximum(0,front(vault)-front(old)))
t=np.abs(x)
pec=gauss(t,.089,.078)*gauss(z,1.35,.099)
chest=smooth((y-.01)/.112)*smooth((.223-t)/.075)*smooth((z-1.165)/.11)*smooth((1.52-z)/.088)
y+=chest*(gap+.021*pec+.003)
# Restore the taper below the pads, leaving the outer lip of each pad in place.
lat=smooth((t-.100)/.083)*smooth((.265-t)/.052)
x+=np.sign(x)*lat*.009*gauss(z,1.33,.119)*smooth((z-1.12)/.12)
# Deltoid to elbow: radial volume, falling to zero before the cuff and plate.
arm=smooth((t-.185)/.057)*smooth((z-1.04)/.155)*smooth((1.449-z)/.090)
x+=np.sign(x)*arm*(.014+.05*(t-.289))
y+=arm*((y+.077)*.123+.006)
# Separate disconnected glove/arm islands from belt and trousers before weight transfer.
m=(z>.7)&(z<1.26);u,v=e[m[e].all(1)].T
_,lab=sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(u)),(u,v)),shape=(len(z),)*2),directed=False)
L,n=np.unique(lab[m],return_counts=True)
for i in n.argsort()[-3:-1]:
 sel=lab==L[i];j=5 if x[sel].mean()>0 else 9
 wrist=smooth((.975-z[sel])/.105);elbow=smooth((z[sel]-1.134)/.13)
 w[sel]=0;w[sel,j]=elbow;w[sel,j+1]=1-wrist-elbow;w[sel,j+2]=wrist
body=(z<1.26)&(~np.isin(lab,L[n.argsort()[-3:-1]]))
w[body,4:12]=0
for side,j in [(x<0,16),(x>=0,12)]:
 sel=body&side&(w.sum(1)<.16);w[sel]=0;w[sel,j]=1
w/=np.maximum(w.sum(1)[:,None],1e-8)
# Keep the belt on the pelvis. The two thighs must not tug across the seam.
m=body&(z>.69)&(z<1.055)
r=smooth((x[m]+.044)/.088);leg=1-smooth((z[m]-.765)/.202)
leg*=1-.44*gauss(x[m],0,.07)*smooth((z[m]-.78)/.082)
temp=np.zeros_like(w[m]);temp[:,0]=1-leg;temp[:,12]=leg*r;temp[:,16]=leg*(1-r)
mix=(smooth((z[m]-.697)/.07)*smooth((1.056-z[m])/.073))[:,None]
w[m]=temp*mix+w[m]*(1-mix)
# Diffuse locally over topology, never across open space.
region=(z>.75)&(z<1.5)
edges=e[region[e].all(1)]
ids,inv=np.unique(edges,return_inverse=True);u,v=inv.reshape(-1,2).T
a=sp.csr_matrix((np.ones(len(u),np.float32),(u,v)),shape=(len(ids),)*2)
a=a+a.T+sp.eye(len(ids),dtype=np.float32);a=sp.diags(1/np.asarray(a.sum(1)).ravel())@a
taper=np.maximum(smooth((z-1.125)/.084)*smooth((1.498-z)/.09)*smooth((t-.10)/.051),gauss(z,.871,.057))[:,None][ids]
q=w[ids].copy()
for i in range(175):q=(a@q)*taper+w[ids]*(1-taper)
w[ids]=q
def measure(v):
 x,y,z=v.T
 def width(h):return np.ptp(np.percentile(x[abs(z-h)<.012],[.2,99.8]))
 def depth(h,l,r):
  return np.ptp(np.percentile(y[(abs(z-h)<.012)&(abs(x)<r)&(abs(x)>l)],[.5,99.5]))
 return dict(chest_depth=depth(1.34,0,.16),shoulder_width=width(1.42),upper_arm_depth=depth(1.30,.222,.4),deltoid_span=width(1.34),height=np.ptp(z))
out={k:{n:round(float(d),5) for n,d in measure(v).items()} for k,v in [('Vault',vault),('MkI_before',old),('MkI_after',p)]}
print(out);json.dump(out,open('proof/leather-fit.json','w'),indent=2)
np.savez('art/fit.npz',p=p,w=w)
