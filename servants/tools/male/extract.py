"""Blender 4.4.3. Export the registered skin, original UVs and effectors to the offline plate baker."""
import bpy,os,sys,json,numpy as np
from pathlib import Path
key=sys.argv[-1];out=Path(os.environ['O'])
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
obj=max((o for o in scene.objects if o.type=='MESH' and not o.hide_render),key=lambda o:len(o.data.vertices))
names=json.load(open(os.environ['A']+'/lastdraw-20/motion.json'))['names']
def pose(k,i):
 arm.animation_data.action=next(a for a in bpy.data.actions if a.name.startswith(k+' |'))
 arm.update_tag();scene.frame_set(i);bpy.context.view_layer.update()
 return np.array([arm.matrix_world@arm.pose.bones[n].matrix for n in names])
zero=pose('01',1)
walk=np.stack([pose('11',1+i*4) for i in range(8)])
bind=np.array([arm.matrix_world@arm.data.bones[n].matrix_local for n in names])
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True);bpy.context.view_layer.objects.active=obj
print('Inspect',key,obj.name,len(obj.data.vertices),[(m.type,getattr(m,'use_deform_preserve_volume','')) for m in obj.modifiers],[(i.name,i.size[:],i.colorspace_settings.name) for i in bpy.data.images],flush=True)
if len(obj.data.vertices)>65000:
 m=obj.modifiers.new('Render detail','DECIMATE');m.ratio=max(52000/len(obj.data.vertices),.092 if key=='T51b' else .17)
 bpy.ops.object.modifier_move_to_index(modifier=m.name,index=0);bpy.ops.object.modifier_apply(modifier=m.name)
mesh=obj.data;mesh.calc_loop_triangles()
def get(group,k,c,typ='f'):
 a=np.empty(len(group)*c,typ);group.foreach_get(k,a)
 return a.reshape(-1,c)
v=get(mesh.vertices,'co',3)
v=v@np.array(obj.matrix_world)[:3,:3].T+np.array(obj.matrix_world)[:3,3]
faces=get(mesh.loop_triangles,'vertices',3,'i')
uv=get(mesh.uv_layers.active.data,'uv',2)[get(mesh.loop_triangles,'loops',3,'i')]
weights=np.zeros((len(v),20),'f')
idx={g.index:names.index(g.name) for g in obj.vertex_groups if g.name in names}
for i,a in enumerate(mesh.vertices):
 for g in a.groups:
  if g.group in idx:weights[i,idx[g.group]]=g.weight
assert weights.sum(1).min()>.001
weights/=weights.sum(1)[:,None]
mat=obj.data.materials[0]
print('Shader',key,[(n.name,[(s.name,str(s.default_value)[:25]) for s in n.inputs if s.type=='VALUE' and s.name in ['Gamma','Strength','Roughness','Metallic']]) for n in mat.node_tree.nodes],flush=True)
tex=next(n.image for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image and n.image.colorspace_settings.name=='sRGB')
if tex.packed_file:(out/(key+'.image')).write_bytes(tex.packed_file.data)
else:tex.save(filepath=str(out/(key+'.png')))
np.savez(out/(key+'.npz'),v=v,faces=faces,uv=uv,weights=weights,zero=zero,bind=bind,walk=walk,names=names)
print('Complete',key,len(v),zero[0,:3,3],flush=True)
if key=='T51b':
 # Convert separately parented plates to rigid weights in bind coordinates.
 pose('01',1)
 vertices=[v];triangles=[faces];texcoords=[uv];influences=[weights];offset=len(v)
 for part in list(scene.objects):
  if part.type!='MESH' or part.hide_render or part is obj:continue
  assert part.parent_type=='BONE'
  j=names.index(part.parent_bone)
  bpy.ops.object.select_all(action='DESELECT')
  part.select_set(True);bpy.context.view_layer.objects.active=part
  if len(part.data.vertices)>8000:
   dec=part.modifiers.new('Plate render','DECIMATE');dec.ratio=max(3000/len(part.data.vertices),.092)
   bpy.ops.object.modifier_apply(modifier=dec.name)
  mesh=part.data;mesh.calc_loop_triangles()
  T=bind[j]@np.linalg.inv(zero[j])@np.array(part.matrix_world)
  a=get(mesh.vertices,'co',3)@T[:3,:3].T+T[:3,3]
  vertices.append(a);triangles.append(offset+get(mesh.loop_triangles,'vertices',3,'i'))
  texcoords.append(get(mesh.uv_layers.active.data,'uv',2)[get(mesh.loop_triangles,'loops',3,'i')])
  w=np.zeros((len(a),20),'f');w[:,j]=1
  influences.append(w);offset+=len(a)
 np.savez(out/(key+'.npz'),v=np.vstack(vertices),faces=np.vstack(triangles),uv=np.vstack(texcoords),weights=np.vstack(influences),zero=zero,bind=bind,walk=walk,names=names)
 print('Rigid shell',offset)

if key=='Vault':
 banks={a:np.stack([pose(a,i) for i in frames]) for a,frames in [
  ('01',[1]),('11',range(1,33,2)),('34',[1]),('51',range(1,34,4)),('52',range(1,42,4))]}
 np.savez(out/'classic.npz',**banks)
