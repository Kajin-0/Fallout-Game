"""Triangle-level cross leg checks below the joined saddle."""
import bpy,numpy as np,os,json
from pathlib import Path
from mathutils.bvhtree import BVHTree
O=Path(os.environ['O']);F=Path(os.environ['F'])
src=np.load(O/'Vault-skin.npz')
before=np.load(O/'before.npz');bind=np.linalg.inv(src['bind'])
v=before['v'];f=src['faces'];x,y,z=v.T
# Subset the two opposing inner thighs, retaining the same numbered faces.
meshes=[]
for sign in [-1,1]:
 keep=(sign*x>.001)&(sign*x<.209)&(z<.812)&(z>.53)
 faces=f[keep[f].all(1)]
 ids,n=np.unique(faces,return_inverse=True)
 meshes.append((ids,n.reshape(faces.shape).tolist()))
def overlap(w,v,m):
 trees=[]
 for ids,tri in meshes:
  g=(w[ids]@m).reshape(-1,3,4)
  p=np.einsum('ijk,ik->ij',g[:,:,:3],v[ids])+g[:,:,3]
  trees.append(BVHTree.FromPolygons(p.tolist(),tri,all_triangles=True))
 return len(trees[0].overlap(trees[1]))
raw={k:a for k,a in np.load(O/'Vault-keys.npz').items() if '/' in k}
raw.update(dict(np.load(O/'classic-poses.npz')))
raw.update({k[:-4]+'/Run':a for k,a in np.load(F/'Vault-run.npz').items() if k.endswith('_mat')})
old=before['w'],v;new=src['weights'],src['v']
rows={};count=0
for k,t in raw.items():
 for i,key in enumerate(t):
  m=(key@bind)[:,:3,:].reshape(20,-1)
  pairs=[overlap(*q,m) for q in (old,new)]
  count+=1
  if max(pairs)>0:rows[k+':'+str(i)]=pairs
print(count,len(rows),list(rows.items())[:20],flush=True)
(F/'inner-thigh.json').write_text(json.dumps(dict(samples=count,triangles=[len(q) for _,q in meshes],crossingPairs=rows),indent=1))
