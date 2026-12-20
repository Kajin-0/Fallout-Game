"""Measure the cross section of identical dressed thigh rings in femur space."""
from rig import *
from scipy.spatial import ConvexHull
src=np.load(O/'Vault-skin.npz')
qa={}
ref=np.load(O/'before.npz')
inv=np.linalg.inv(src['bind'])
clips={k:m for k,m in np.load(O/'Vault-keys.npz').items() if '/' in k}
clips.update(dict(np.load(O/'classic-poses.npz')))
clips.update({k[:-4]+'/Run':m for k,m in np.load(R/'proof/Vault-run.npz').items() if k.endswith('_mat')})
T=np.vstack(list(clips.values()))@inv
results=[]
for j,side in [(12,1),(16,-1)]:
 for h in [.645,.735,.774]:
  x,y,z=ref['v'].T
  ids=(np.abs(z-h)<.009)&(x*side>0)&(x*side<.29)&(ref['w'][:,j]>.45)
  for label,v,w in [('R13',ref['v'],ref['w']),('R14',src['v'],src['weights'])]:
   # Undo the posed femur rotation for a consistent transverse view.
   base=ConvexHull(v[ids,:2]).volume
   m=(w[ids]@T[:,:,:3].reshape(len(T),20,-1)).reshape(len(T),-1,3,4)
   p=np.einsum('nijk,ik->nij',m,np.c_[v[ids],np.ones(ids.sum())])
   p=(p-T[:,j,None,:3,3])@T[:,j,:3,:3]
   a=np.array([ConvexHull(u[:,:2]).volume/base for u in p])
   steps=np.concatenate([abs(row[1:]-row[:-1]) for row in np.split(a,np.cumsum([len(m) for m in clips.values()])[:-1])])
   results.append([label,j,h,int(ids.sum()),round(base*1e4,1),np.round(np.percentile(a,[0,1,50,99,100]),4).tolist(),round(float(steps.max()),4)])
   print(results[-1])
(R/'proof/thigh-rings.json').write_text(json.dumps(results))
