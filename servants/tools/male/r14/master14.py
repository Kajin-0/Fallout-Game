"""Apply the Vault-only revision to the existing fully animated cast."""
from pathlib import Path
import os,sys,bpy,numpy as np
sys.path.insert(0,str(Path(__file__).parents[1]))
import hands
O=Path(os.environ['O']);F=Path(os.environ['F'])
scene=bpy.context.scene
objects=bpy.data.objects
scene['Identity']=0;scene.update_tag()
scene.frame_set(1)
src=np.load(O/'Vault-skin.npz')
takes=np.load(O/'Vault-keys.npz')
def coords(block):
 v=np.empty((len(block.data),3),'f')
 block.data.foreach_get('co',v.ravel());return v
def weights(obj,names):
 w=np.zeros((len(obj.data.vertices),len(names)),'f')
 for v in obj.data.vertices:
  for g in v.groups:
   name=obj.vertex_groups[g.group].name
   if name in names:w[v.index,names.index(name)]=g.weight
 return w
for j,key in enumerate('ABCD'):
 o=objects['Face '+key]
 np.savez(O/f'shape{j}.npz',v=coords(o.data.shape_keys.key_blocks['Sculpt '+key]),w=weights(o,['pelvis','torso','neck','head']))
# Match the new point of ground contact in the chest fall.
from mathutils import Matrix
rig=objects['Gate · Vault'];action=bpy.data.actions['body/Chest']
root=src['names'].tolist()[0]
local=rig.data.bones[root].matrix_local.inverted()@Matrix(takes['body/Chest'][11,0].tolist())
for curve in action.fcurves:
 if curve.data_path=='pose.bones["'+root+'"].location':
  pt=next(pt for pt in curve.keyframe_points if pt.co.x==45)
  assert abs(pt.co.y-local.translation[curve.array_index])<.005
  pt.co.y=local.translation[curve.array_index]
  curve.update()
for kind in ['Vault','Entry','Chest','Chunk']:
 main=kind=='Vault'
 obj=objects[kind if main else 'Variant · '+kind]
 keys=obj.data.shape_keys.key_blocks
 original=keys['R9 sculpt' if main else 'Body']
 part=src if main else np.load(O/('Vault-'+kind+'.npz'))
 v=part['v'];w=part['weights' if main else 'w'];old=coords(original)
 changed=(np.linalg.norm(v-old,axis=1)>1e-6)
 print(kind,len(v),sum(changed),np.max(abs(v-old)),flush=True)
 assert not changed[old[:,2]>1.05].any()
 new=obj.shape_key_add(name='R14 · Seat and thighs',from_mix=False)
 new.relative_key=original;new.data.foreach_set('co',v.astype('f').ravel());new.value=1.
 names=src['names'].tolist()
 dw=w-weights(obj,names)
 for j,n in enumerate(names):
  group=obj.vertex_groups[n]
  ids=np.flatnonzero(dw[:,j])
  for i in ids:group.add([int(i)],float(w[i,j]),'REPLACE')
 assert np.max(abs(weights(obj,names)-w))<1.e-6
for name in ['pistol','huntingRifle']:
 obj=objects[name]
 geom=bpy.data.meshes.new(name+' R14')
 v=takes[name+'0'];t=takes[name+'1']
 geom.from_pydata(v.tolist(),[],t.tolist());geom.update()
 obj.data=geom
 obj.vertex_groups.clear()
 obj.vertex_groups.new(name='socket.'+name).add(list(range(len(v))),1,'REPLACE')
 colors,idx=np.unique(takes[name+'2'],axis=0,return_inverse=True)
 for r,g,b,s in colors:
  a=bpy.data.materials.new(name+' finish')
  a.diffuse_color=(*(np.array([r,g,b])/255)**2.2,1)
  a.metallic=float(s)/100;geom.materials.append(a)
 geom.polygons.foreach_set('material_index',idx.astype('i').ravel())
for kind in ['under','under-','under+']:
 a=hands.spec('Vault',-1,kind)[2]+np.pi/2
 cs,sn=np.cos(a),np.sin(a)
 turn=np.array([[1,0,0],[0,cs,-sn],[0,sn,cs]])
 v=hands.geometry('Vault',-1,kind)[0]@turn@src['zero'][11,:3,:3]@src['bind'][11,:3,:3].T+src['bind'][11,:3,3]
 objects['Palm.L'].data.shape_keys.key_blocks[kind].data.foreach_set('co',v.astype('f').ravel())
for key in ['albedo.png','relief.png']:
 old=bpy.data.images[key]
 new=bpy.data.images.load(str(F.parent/'surfaces'/key))
 new.colorspace_settings.name=old.colorspace_settings.name
 new.pack();new.filepath='//../surfaces/'+key
 old.user_remap(new);bpy.data.images.remove(old);new.name=key
from r14.brace import brace
import json
brace(rig,names,takes,scene,json.load(open(O/'Vault-motion.json')))
bpy.data.texts['Read me'].write('\nR14 · The lower body shape is relative to R9 sculpt. Set its value to zero to compare forms. The paired weight delta is in Vault-R14.npz. Weapon meshes remain rigid on their original sockets.')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(F/'cast.blend'),compress=True)
print('Saved',len(bpy.data.actions))
