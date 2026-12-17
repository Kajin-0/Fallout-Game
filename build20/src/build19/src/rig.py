import bpy,sys,os,numpy as np,json
from mathutils import Vector as V,Quaternion as Q,Matrix as M
from math import radians
skin=sys.argv[-1];scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
base=next(o for o in scene.objects if o.type=='MESH' and len(o.data.vertices)>10000)
names=[g.name for g in base.vertex_groups]
for o in list(scene.objects):
 if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
for action in bpy.data.actions:action.use_fake_user=True
bpy.data.orphans_purge(do_recursive=True)
with bpy.data.libraries.load(os.path.abspath('refs/'+skin+'.blend')) as (src,dst):dst.objects=['Mesh_0']
o=dst.objects[0];o.name=skin;scene.collection.objects.link(o)
data=np.load('rigs/'+skin+'.npz')
p=data['p'];w=data['w']
assert len(p)>=len(o.data.vertices)
if skin=='Peasant':exec(open('src/seams.py').read())
o.data.vertices.foreach_set('co',np.ascontiguousarray(p,dtype='f').ravel())
for name,v in zip(names,w.T):
 g=o.vertex_groups.new(name=name);b=np.rint(v*1024).astype(int);ix=b.argsort();bins=np.searchsorted(b[ix],np.arange(1,1026))
 for i,(st,en) in enumerate(zip(bins,bins[1:]),1):
  if en>st:g.add(ix[st:en].tolist(),i/1024,'REPLACE')
o.parent=arm
mod=o.modifiers.new('Deform','ARMATURE');mod.object=arm;mod.use_deform_preserve_volume=True
o.data.update();arm.name=skin+' | Motion'
def play(k,i):
 arm.animation_data.action=next(a for a in bpy.data.actions if a.name.startswith(k+' |'));arm.update_tag();scene.frame_set(i);bpy.context.view_layer.update()
play('01',1)
if skin=='Peasant':exec(open('src/gait.py').read())
def points():
 dep=bpy.context.evaluated_depsgraph_get()
 mesh=o.evaluated_get(dep).data;xyz=np.empty((len(mesh.vertices),3),'f');mesh.vertices.foreach_get('co',xyz.ravel())
 return xyz
if skin=='Metal':
 # Longer armored heels pitch under the support plane in the crossover. Replant the root.
 for key in ('10','11'):
  for i in range(1,34,4 if key=='10' else 2):
   play(key,i);base=arm.pose.bones['pelvis'];delta=points()[:,2].min()
   m=base.matrix.copy();m.translation.z-=float(delta);base.matrix=m
   base.keyframe_insert(data_path='location',frame=i,group='pelvis')
rows={}
for k,ids in ([('01',[1]),('11',range(1,33,2)),('20',range(1,29,3)),('31',range(1,47,3)),('32',range(1,23,3)),('33',[1,4,7,10]),('34',[1])] if skin=='Metal' else [('01',[1]),('19',range(1,33,4))]):
 for i in ids:
  play(k,i);xyz=points()
  stats={'min':xyz.min(0).tolist(),'max':xyz.max(0).tolist(),'boot':[float(xyz[(p[:,2]<.18)&(p[:,0]*sg>0),2].min()) for sg in [1,-1]]}
  if k=='31' and i==19:stats['bones']={b.name:list(b.head) for b in arm.pose.bones}
  rows[k+'-'+str(i)]=stats
open('tmp/'+skin+'-finite','w').write(str(all(np.isfinite(item['min']).all() for item in rows.values())))
json.dump(rows,open('proof/'+skin+'-rig.json','w'),indent=1,allow_nan=False)
play('01' if skin=='Metal' else '19',1)
scene.frame_start=1;scene.frame_end=33
scene.render.filepath='//preview/frame_'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);bpy.context.view_layer.objects.active=arm
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('rigs/Rig19_'+skin+'.blend'),compress=True)
