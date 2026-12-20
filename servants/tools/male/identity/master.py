"""Create a packed, non-destructive variant stack on the animated R10 actor."""
import bpy,numpy as np,os,json
from pathlib import Path
from mathutils import Vector
O=Path(os.environ['O']);F=Path(os.environ['F'])
scene=bpy.context.scene
rig=bpy.data.objects['Gate · Vault']
colors=[[180,124,89],[208,150,113],[119,72,51],[196,141,103],[157,98,68]]
bpy.context.preferences.filepaths.save_version=0
scene['Identity']=1
scene.id_properties_ui('Identity').update(min=0,max=4,description='0 original, 1 A, 2 B, 3 C, 4 D')
scene['Groom']=True
scene['Beard']=True
def drive(obj,prop,exp,axis=None,extra=None):
 d=(obj.driver_add(prop) if axis is None else obj.driver_add(prop,axis)).driver
 for prefix,key in [('n','Identity')]+([('use',extra)] if extra else []):
  a=d.variables.new();a.name=prefix;a.type='SINGLE_PROP';t=a.targets[0];t.id_type='SCENE';t.id=scene;t.data_path='["'+key+'"]'
 d.expression=exp
def tint(socket,hand=False):
 for j in range(3):
  values=[(a[j]/(255 if hand else colors[0][j]))**2.2 for a in colors]
  if hand:values[0]=socket.default_value[j]
  drive(socket,'default_value','+'.join('%.7f*(n==%d)'%(v,i) for i,v in enumerate(values)),j)
def packed(path,raw=False):
 im=bpy.data.images.load(str(O/path))
 if raw:im.colorspace_settings.name='Non-Color'
 im.pack();im.filepath='//maps/'+path
 return im
def material(name):
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 tree=mat.node_tree
 return mat,tree.nodes,tree.nodes.get('Principled BSDF'),tree.links.new
def attach(obj,i,extra=None):
 mod=obj.modifiers.new('Standard male','ARMATURE');mod.object=rig
 for prop in ('hide_render','hide_viewport'):
  drive(obj,prop,'n!='+str(i+1)+(' or not use' if extra else ''),extra=extra)
def geometry(label,v,f):
 m=bpy.data.meshes.new(label)
 m.vertices.add(len(v));m.vertices.foreach_set('co',np.ascontiguousarray(v,'f').ravel())
 m.loops.add(f.size);m.loops.foreach_set('vertex_index',np.ascontiguousarray(f,'i').ravel())
 m.polygons.add(len(f));m.polygons.foreach_set('loop_start',np.arange(0,f.size,f.shape[1],dtype='i'))
 m.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
 m.update(calc_edges=True)
 o=bpy.data.objects.new(label,m);coll.objects.link(o)
 return o,m
# Preserve all corrective shapes. The original shell can be restored by a single switch.
for name in ['Vault','Variant · Entry','Variant · Chest','Variant · Chunk']:
 obj=bpy.data.objects[name];m=obj.data
 verts=np.empty((len(m.vertices),3),'f')
 (m.shape_keys.key_blocks['R9 sculpt'].data if m.shape_keys else m.vertices).foreach_get('co',verts.ravel())
 x,y,z=verts.T
 # Follow the existing tilted collar. Close the short inner ring inside the
 # fitted neck rather than cutting a plane through the back of the suit.
 line=1.557-.26*np.clip(y,-.094,.037)
 fade=np.clip((z-line)/.026,0,1)
 fade=np.maximum(fade,np.clip((y-.045)/.045,0,1)*np.clip((z-1.539)/.012,0,1))
 fade*=np.clip((.119-abs(x))/.024,0,1)
 ring=verts.copy()
 ring[:,0]*=1-.74*fade
 ring[:,1]+=(-.019-y)*.82*fade
 if not m.shape_keys:obj.shape_key_add(name='Body')
 bridge=obj.shape_key_add(name='Inner collar',from_mix=False)
 bridge.data.foreach_set('co',(ring-verts+np.array([p.co[:] for p in m.shape_keys.key_blocks[0].data])).astype('f').ravel())
 drive(bridge,'value','n>0')
 mask=(abs(x)<.112)&(z>1.606)&(y>-.12)
 group=obj.vertex_groups.new(name='Donor head');group.add(np.flatnonzero(mask).tolist(),1,'REPLACE')
 clip=obj.modifiers.new('Interchangeable head','MASK');clip.vertex_group=group.name;clip.invert_vertex_group=True
 for prop in ['show_render','show_viewport']:drive(clip,prop,'n>0')
mat=bpy.data.objects['Vault'].data.materials[0]
tree=mat.node_tree;nodes=tree.nodes;link=tree.links.new;bsdf=nodes.get('Principled BSDF')
tex=bsdf.inputs['Base Color'].links[0].from_node
code=next(n for n in nodes if n.type=='TEX_IMAGE' and n.image.name.startswith('material'))
compare=nodes.new('ShaderNodeMath');compare.operation='COMPARE';compare.location=(-350,670);compare.inputs[1].default_value=70/255;compare.inputs[2].default_value=.032
link(code.outputs[0],compare.inputs[0])
scale=nodes.new('ShaderNodeMixRGB');scale.location=(-40,470);scale.blend_type='MULTIPLY'
link(tex.outputs[0],scale.inputs[1]);link(compare.outputs[0],scale.inputs[0]);link(scale.outputs[0],bsdf.inputs[0]);tint(scale.inputs[2])
for side in 'RL':
 palm=bpy.data.objects['Palm.'+side]
 palm.data.materials[0].use_nodes=True
 tint(palm.data.materials[0].node_tree.nodes.get('Principled BSDF').inputs[0],True)
normal=packed('texture_0_normal.png',True);rough=packed('texture_0_roughness.png',True)
for i,key in enumerate('ABCD'):
 coll=bpy.data.collections.new('Identity '+key);scene.collection.children.link(coll)
 file=np.load(O/f'shape{i}.npz')
 obj,m=geometry('Face '+key,file['basis'],file['faces'])
 obj.shape_key_add(name='Fitted basis')
 keyblock=obj.shape_key_add(name='Sculpt '+key)
 keyblock.data.foreach_set('co',file['v'].astype('f').ravel());keyblock.value=1
 m.uv_layers.new(name='Head').data.foreach_set('uv',file['uv'].astype('f').ravel())
 for j,n in enumerate(['pelvis','torso','neck','head']):
  group=obj.vertex_groups.new(name=n);w=file['w'][:,j]
  for a in np.flatnonzero(w):group.add([int(a)],float(w[a]),'REPLACE')
 attach(obj,i)
 mat,n,b,link=material('Complexion '+key);m.materials.append(mat)
 # Keep the broad area light from washing out the irises on the fitted lid surface.
 b.inputs['Specular IOR Level'].default_value=.205
 for k,(img,slot) in enumerate([(packed(f'skin{i}.png'),'Base Color'),(normal,'Normal'),(rough,'Roughness')]):
  tex=n.new('ShaderNodeTexImage');tex.image=img;tex.location=(-700,360-320*k)
  port=tex.outputs[0]
  if k==1:
   bump=n.new('ShaderNodeNormalMap');bump.inputs['Strength'].default_value=.16;bump.location=(-350,-60);link(port,bump.inputs['Color']);port=bump.outputs[0]
  if k==2:
   ramp=n.new('ShaderNodeMapRange');ramp.inputs[3].default_value=.53;ramp.inputs[4].default_value=.73;ramp.location=(-350,-360);link(port,ramp.inputs[0]);port=ramp.outputs[0]
  link(port,b.inputs[slot])
 for j,part in enumerate(['Groom','Beard']):
  a=np.load(O/f'groom{i}-{j}.npz')
  if not len(a['v']):continue
  ob,m=geometry(part+' '+key,a['v'],a['f']);attach(ob,i,part)
  group=ob.vertex_groups.new(name='head');group.add(list(range(len(m.vertices))),1,'REPLACE')
  attr=m.attributes.new('Pigment','FLOAT_VECTOR','FACE')
  attr.data.foreach_set('vector',np.ascontiguousarray(np.clip(a['c']/255,0,1)**2.2,'f').ravel())
  mat,n,b,link=material(part+' fiber '+key);m.materials.append(mat)
  paint=n.new('ShaderNodeAttribute');paint.attribute_name='Pigment';paint.location=(-390,250)
  link(paint.outputs['Vector'],b.inputs[0]);b.inputs['Roughness'].default_value=.61
 print('Prepared',key,flush=True)
if not scene.camera:
 def place(name,p,location,target):
  o=bpy.data.objects.new(name,p);scene.collection.objects.link(o);o.location=location
  o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
  return o
 cam=bpy.data.cameras.new('Actor orthographic');cam.type='ORTHO';cam.ortho_scale=2.12
 scene.camera=place('View',cam,(2,3.464,2.58),(0,0,.92))
 for j,(pos,power) in enumerate([((3.2,2.5,4.5),380),((-2,2.6,2.7),150),((-.8,-3,3.3),270)]):
  light=bpy.data.lights.new('Softbox','AREA');light.energy=power;light.size=2.6
  place('Area '+str(j),light,pos,(0,0,1.22))
scene.render.engine='CYCLES';scene.cycles.samples=16
scene.render.resolution_x=640;scene.render.resolution_y=720;scene.render.resolution_percentage=100
rig.animation_data.action=bpy.data.actions['classic/shift'];rig.update_tag()
scene.frame_start=1;scene.frame_end=65;scene.frame_set(1);bpy.context.view_layer.update()
bpy.data.texts.new('Read me').write('Scene > Custom Properties > Identity. Set 0 for the original, 1 through 4 for A through D. Groom and Beard switch independent meshes. Face objects retain the fitted basis, sculpt key and the original UV layout. Each group follows the same animated armature. Choose actions on Gate · Vault. Classic and weapon actions use four frames between keys. Runs use two. Original alternate wound objects stay hidden for editing.')
bpy.ops.wm.save_as_mainfile(filepath=str(F/'cast.blend'),compress=True)
print('Saved',len(bpy.data.actions))
