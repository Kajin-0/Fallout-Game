"""Fixed topology, same pose transforms, with the joined central panel included."""
import bpy,os,numpy as np,json
from mathutils.bvhtree import BVHTree
from pathlib import Path
O=Path(os.environ['O']);F=Path(os.environ['F'])
before=np.load(O/'before.npz')
src=np.load(O/'Vault-skin.npz');inv=np.linalg.inv(src['bind'])
f=src['faces']
old=before['w'],before['v'];new=src['weights'],src['v']
x,y,z=before['r9'].T
parts=[]
for sign in [-1,1,0]:
 keep=(sign*x>.001)&(sign*x<.209)&(z<.812)&(z>.53) if sign else (abs(x)<.122)&(z>.756)&(z<.968)
 faces=f[keep[f].all(1)]
 ids,n=np.unique(faces,return_inverse=True)
 parts.append((ids,n.reshape(faces.shape).tolist()))
print('triangles',list(len(t) for _,t in parts),flush=True)
def check(w,v,m):
 trees=[]
 for ids,tri in parts:
  g=(w[ids]@m).reshape(-1,3,4)
  p=np.einsum('ijk,ik->ij',g[:,:,:3],v[ids])+g[:,:,3]
  trees.append(BVHTree.FromPolygons(p.tolist(),tri,all_triangles=True))
 seam=parts[-1][1]
 pairs=[(i,j) for i,j in trees[2].overlap(trees[2]) if i<j and set(seam[i]).isdisjoint(seam[j])]
 return [len(trees[0].overlap(trees[1])),len(pairs)]
def apply(k,i,m):
 m=(m@inv)[:,:3,:].reshape(20,-1)
 rows[k+':'+str(i)]=[check(*q,m) for q in (old,new)]
rows={}
if 'between' not in __import__('sys').argv:
 raw={k:a for k,a in np.load(O/'Vault-keys.npz').items() if '/' in k}
 raw.update(dict(np.load(O/'classic-poses.npz')))
 raw.update({k[:-4]+'/Run':a for k,a in np.load(F/'Vault-run.npz').items() if k.endswith('_mat')})
 for k,t in raw.items():
  for i,key in enumerate(t):apply(k,i,key)
 assert len(rows)==800
 tag='whole'
else:
 rig=bpy.data.objects['Gate · Vault']
 scene=bpy.context.scene
 bones=[rig.pose.bones[n] for n in src['names'].tolist()]
 for k in ['pistol/Walk','huntingRifle/Walk','huntingRifle/Stop2','huntingRifle/Stop6','free/Run','pistol/Run','huntingRifle/Run','classic/kick','classic/interact','body/Forward','body/RiseChest','body/Climb','body/RiseBack','body/Back']:
  a=bpy.data.actions[k]
  rig.animation_data.action=a;rig.update_tag()
  step=2 if k.endswith('/Run') else 4
  for i in range(round((a.frame_range[1]-1)/step)):
   for r in (1,2,3):
    t=1+step*(i+.25*r)
    scene.frame_set(int(t),subframe=t%1)
    apply(k,i+.25*r,np.array([np.array(b.matrix) for b in bones]))
 tag='between'
data=np.array(list(rows.values()))
print(tag,len(data),'nonzero',np.sum(data>0,axis=0),'max',data.max(0),'sum',data.sum(0),flush=True)
print('worst',sorted(rows.items(),key=lambda r:r[1][1][1],reverse=True)[:4],flush=True)
(F/('seam-'+tag+'.json')).write_text(json.dumps(dict(triangles=[len(t) for _,t in parts],rows=rows)))
