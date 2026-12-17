"""Register the two measured silhouette sections to the Vault skeleton in metres."""
import numpy as np,sys
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import connected_components
k=sys.argv[1]
metal=k=='Metal'
s=np.load('refs/'+k+'.npz')
p=s['p'].astype('d')/32000
p[:,2]-=p[:,2].min()
p*=(-1,-1,1.80/p[:,2].max())
tri=s['tri'].astype(int)
u,v=tri.ravel(),np.roll(tri,1,axis=1).ravel()
x,y,z=p.T.copy();side=np.sign(x);r=abs(x)
def ramp(x,a,b):
 w=np.clip((x-a)/(b-a),0,1);return w*w*(3-2*w)
def line(z,a,b):return np.interp(z,a,b)
def graph(u,v):
 a=coo_matrix((np.ones(len(u)),(u,v)),shape=(len(p),len(p))).tocsr()
 return a+a.T
# The boundary in the relaxed Meshy pose is not a vertical plane.
if metal:
 ok=(z[u]<1.254)&(z[v]<1.254)
 n,c=connected_components(graph(u[ok],v[ok]),directed=False)
 a=np.isin(c,np.where((np.bincount(c)>500)&(np.bincount(c)<6000))[0])
 assert 4600<sum(a)<9300
 shoulder=ramp(r,.179,.244)*ramp(z,1.22,1.32)
 arm=np.where(z<1.254,a.astype(float),ramp(r,.18,.24))
 seam=np.zeros(len(tri),dtype='i')
else:
 # The supplied jacket is welded to the torso beneath the arms and at the hands.
 threshold=line(z,[.74,.79,.84,.92,.98,1.04,1.13,1.24,1.31,1.39],[.227,.224,.209,.207,.207,.20,.212,.205,.196,.185])
 a=(r>threshold)&(z>.765)
 arm=np.where(z<1.32,a.astype(float),ramp(r,.15,.233))
 seam=(a[tri].sum(1)>=2).astype('i')*(z[tri].mean(1)<1.315)
 exec(open('src/split.py').read())
# Open the narrow stance for the shared ankle pivots, preserve wrapped boot thickness.
lower=ramp(z,.95,.70)
if metal:
 p[:,0]+=side*line(z,[0,.15,.5,.80,.98],[0,-.004,-.012,-.009,0])*(1-arm)
 p[:,1]+=line(z,[0,.12,.38,.53,.82,1.02,1.35,1.7],[.007,.001,.036,.056,.011,.015,.014,-.005])*(1-arm)
 p[:,0]+=side*arm*line(z,[.75,.93,1.14,1.27,1.47],[-.022,-.018,-.006,.004,0])
 p[:,1]+=arm*line(z,[.8,.91,1.12,1.32,1.5],[-.051,-.048,-.014,0,0])
else:
 p[:,0]+=side*line(z,[0,.15,.50,.70,.8,.96],[.124,.121,.066,.034,.016,0])*(1-arm)
 p[:,1]+=line(z,[0,.15,.29,.52,.74,1.12,1.6],[.05,.055,.069,.066,.025,.006,-.025])*(1-arm)
 p[:,0]+=side*arm*line(z,[.8,1.1,1.22,1.35,1.51],[.082,.077,.064,.039,0])
 p[:,1]+=arm*line(z,[.8,.97,1.2,1.36,1.55],[-.131,-.12,-.10,-.073,0])
 p[:,2]+=arm*line(z,[.75,1.13,1.23,1.4],[0,.011,.026,0])
q=p.copy()
if metal:
 # Spikes and shin flanges are attached to the underlying plate, not to nearby bones.
 q[:,0]=side*np.where(z<.53,np.clip(abs(q[:,0]),.16,.336),abs(q[:,0]))
else:
 q[:,1]-=.01*ramp(z,1.28,1.60)
ref=np.load('../lastdraw-15-build/vault.npy')
w=np.load('../lastdraw-15-build/w.npy')
d,idx=cKDTree(ref).query(q,10,workers=3);frac=1/(.00004+d*d);frac/=frac.sum(1)[:,None]
weights=sum(w[j]*t[:,None] for j,t in zip(idx.T,frac.T))
# Remove cross-limb leaks. Use hinge blends at the cuff and elbow.
for right in [True,False]:
 row=side==(1 if right else -1)
 j=4 if right else 8
 l=12 if right else 16
 hand=ramp(p[:,2],.97,.88)
 forearm=ramp(p[:,2],1.275,1.13)
 body=np.zeros_like(weights)
 body[:,j+1]=1-forearm;body[:,j+2]=forearm-hand;body[:,j+3]=hand
 lo=row&(z<(1.32 if metal else 1.268))&(arm>.5)
 weights[lo]=body[lo]
 # Eliminate cross-body influence on trouser legs, kneecaps and boots.
 leg=row&(z<.83)&(arm<.5)
 wt=weights[:,l:l+4].copy()
 knee=ramp(z,.443,.595)
 boot=ramp(z,.195,.079)
 toe=wt[:,3]/np.maximum(.001,wt[:,2:].sum(1))
 wt=np.stack([knee,1-knee-boot,boot*(1-toe),boot*toe],axis=1)
 weights[leg]=0;weights[leg,l:l+4]=wt[leg]
 if metal:
  # A shallow clavicle roll carries the shoulder caps. The distant spines share these weights.
  mask=row&(z>1.26)&(r>.117)
  plate=ramp(z,1.265,1.448)*ramp(r,.117,.164)
  cap=np.zeros_like(weights);cap[:,1]=.49;cap[:,j]=.46;cap[:,j+1]=.05
  t=plate[mask,None];weights[mask]=weights[mask]*(1-t)+cap[mask]*t
  weights[mask,2:4]=0
 # Constrain the torso behind a loose garment.
 torso=row&(z>1.)&(z<(1.32 if metal else 1.268))&(arm<.5)
 weights[torso,4:]=0
 weights[torso,1]+=1-weights[torso].sum(1)
 weights[torso,2:4]=0
 belt=row&(z>=.83)&(z<=1.)&(arm<.5)
 weights[belt,4:12]=0
 weights[belt,0]+=1-weights[belt].sum(1)
weights=np.clip(weights,0,1);weights/=np.maximum(1e-8,weights.sum(1)[:,None])
mask=~((z[u]<1.32)&(z[v]<1.32)&(a[u]!=a[v]))
g=graph(u[mask],v[mask]);avg=diags(1/np.maximum(1,g.sum(1).A1))@g
for _ in range(7):weights=weights*.55+.45*(avg@weights)
weights[weights<.001]=0;weights/=weights.sum(1)[:,None]
assert np.isfinite(weights).all()
if not metal:
 caps=[]
 for edges in holes:
  loop=np.unique(edges)
  m=p[loop].mean(0)
  ii=len(p);m[0]+=np.sign(m[0])*(-.005 if a[loop].mean()>.5 else .007)
  p=np.vstack((p,m));weights=np.vstack((weights,weights[loop].mean(0)))
  for i,j in edges:caps.append((j,i,ii))
 faces=np.vstack((tri,caps))
 # Relax boundary distortion without smoothing the textured clothing.
 g=graph(faces.ravel(),np.roll(faces,1,axis=1).ravel())
 avg=diags(1/np.maximum(1,g.sum(1).A1))@g
 near=np.unique(boundary)
 for _ in range(3):
  p[near]=.55*p[near]+.45*(avg@p)[near]
  weights[near]=.64*weights[near]+.36*(avg@weights)[near]
 cloth=np.where((abs(p[:,0])>.174)&(abs(p[:,0])<.269)&(p[:,2]>.76)&(p[:,2]<.94)&(abs(p[:,1])<.099))[0]
 for _ in range(10):
  p[cloth]=.38*p[cloth]+.62*(avg@p)[cloth]
  weights[cloth]=.38*weights[cloth]+.62*(avg@weights)[cloth]
 # Shape the side seam as a continuous trouser panel where the original fingers met the fabric.
 xx,yy,zz=p.T.copy()
 panel=(abs(xx)>.169)&(abs(xx)<.271)&(zz>.748)&(zz<.975)&(abs(yy)<.13)
 depth=line(zz,[.748,.79,.84,.88,.93,.975],[.252,.244,.231,.221,.210,.201])-3.55*(yy-.006)**2
 mix=ramp(zz,.748,.788)*ramp(zz,.975,.935)*ramp(abs(yy),.126,.076)*ramp(abs(xx),.169,.197)*panel
 p[:,0]+=(np.sign(xx)*depth-xx)*mix
 # Match the neighboring leg weights across the join.
 for sg,bone in [(1,12),(-1,16)]:
  mask=(xx*sg>0)&panel; t=mix[mask,None]
  f=ramp(zz[mask],.80,.98)
  wtemp=np.zeros_like(weights[mask]);wtemp[:,0]=f;wtemp[:,bone]=1-f
  weights[mask]=wtemp*t+weights[mask]*(1-t)
 np.save('rigs/Peasant-faces.npy',faces)
np.savez('rigs/'+k+'.npz',p=p.astype('f'),w=weights.astype('f'),seam=seam,arm=a,p0=np.column_stack((x,y,z)).astype('f'))
print(k,len(p),sum(a),weights.sum(1).min())
