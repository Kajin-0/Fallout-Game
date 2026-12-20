"""Independent action playback, evaluating the saved master and rigid meshes."""
from pathlib import Path
import bpy,numpy as np,json,os
from mathutils.bvhtree import BVHTree
O=Path(os.environ['O']);F=Path(os.environ['F'])
sc=bpy.context.scene;objects=bpy.data.objects
rig=objects['Gate · Vault'];actor=objects['Vault']
raw=dict(np.load(O/'Vault-keys.npz'));run=np.load(F/'Vault-run.npz')
motion=json.load(open(O/'Vault-motion.json'))
src=np.load(O/'Vault-skin.npz')
inv=np.linalg.inv(src['bind'])
bpy.context.scene['Identity']=0
def sample(obj):
 mesh=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
 v=np.empty((len(mesh.vertices),3),'f')
 mesh.vertices.foreach_get('co',v.ravel())
 return v
def action(name):
 rig.animation_data.action=bpy.data.actions[name];rig.update_tag()
def distances(a,b):return np.linalg.norm(a-b,axis=1)*1000
def lbs(v,w,m):
 z=(w@(m@inv)[:,:3,:].reshape(20,-1)).reshape(-1,3,4)
 return np.einsum('ijk,ik->ij',z[:,:,:3],v)+z[:,:,3]
report={};results=[]
for name,steps in [('pistol/Idle',range(11)),('free/Run',range(20)),('body/Forward',range(6)),('body/Climb',range(8)),('body/RiseChest',range(11)),('body/Back',range(10)),('body/RiseBack',range(17)),('huntingRifle/Idle',range(15)),('huntingRifle/FireHigh',range(8)),('pistol/Walk',range(8)),('classic/kick',range(16)),('classic/interact',range(20))]:
 action(name)
 wipe=np.load(O/'wipe.npy');running=name.endswith('/Run')
 seq=run['free_mat'] if running else np.load(O/'classic-poses.npz')[name] if name.startswith('classic') else raw[name]
 v=src['v'];w=src['weights']
 for i in steps:
  sc.frame_set(1+(2 if running else 4)*i)
  pred=wipe[i] if name=='pistol/Idle' else lbs(v,w,seq[i])
  err=distances(sample(actor),pred)
  results.append((name,i,float(err.max())))
 print(name,max(t[-1] for t in results if t[0]==name),flush=True)
for kind,clip,i in [('Entry','Chest',3),('Chest','Chest',7),('Chest','Chest',11),('Chest','Chest',18),('Chunk','Chunk',1),('Chunk','Chunk',13),('Chunk','Chunk',21)]:
 action('body/'+clip);obj=objects['Variant · '+kind]
 obj.hide_set(False);sc.frame_set(1+4*i)
 part=np.load(O/('Vault-'+kind+'.npz'))
 diff=distances(sample(obj),lbs(part['v'],part['w'],raw['body/'+clip][i]))
 obj.hide_set(True)
 results.append((kind,i,float(diff.max())))
 print(kind,i,float(diff.max()),flush=True)
report['evaluated']=results
# Inspect intermediate poses as well. Export actual object-space hand surfaces
# in socket coordinates for the independent triangle depth test.
tests={};points=[];mismatch=[];roundtrip=[]
for take,rows in motion.items():
 w=take.split('/')[0]
 if w not in ['pistol','huntingRifle'] or '/Stop' in take:continue
 action(take)
 vv=raw[w+'0'];tests[take]=[]
 for t in range(4*(len(rows)-1)+1):
  meta=rows[t//4]
  if not meta['prop']:continue
  sc.frame_set(1+t)
  socket=rig.pose.bones['socket.'+w]
  T=np.array(socket.matrix@socket.bone.matrix_local.inverted())
  if t%4==0:
   p=np.array(meta['prop'])
   pred=vv@p[3:].reshape(3,3).T+p[:3]
   roundtrip.append((take,t,float(distances(sample(objects[w]),pred).max())))
  hands=[(sample(objects['Palm.'+s])-T[:3,3])@T[:3,:3] for s in 'RL']
  points.append(hands);tests[take].append([t,len(points)-1])
 print(take,len(tests[take]),flush=True)
report['rigid']=roundtrip
np.save(O/'sample-hands.npy',np.asarray(points,'f'))
(O/'sample-hands.json').write_text(json.dumps(tests))
(F/'meshQA.json').write_text(json.dumps(report))
print('master mm',max(r[2] for r in results),'prop mm',max(r[2] for r in roundtrip))
assert max(r[2] for r in results+roundtrip)<.05
