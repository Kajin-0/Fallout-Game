"""Blender 4.4.3. Editable keys and sockets from exactly the retargeted matrices."""
import bpy,os,sys,numpy as np,json
from mathutils import Matrix,Vector
from pathlib import Path
O=Path(os.environ['O']);out=Path(os.environ['R'])/'actors';out.mkdir(exist_ok=True)
key=sys.argv[-1]
src=np.load(O/(key+'.npz'));takes=np.load(O/(key+'-keys.npz'))
table=json.load(open(O/(key+'-motion.json')))
names=src['names'].tolist()
ids=['huntingRifle','combatShotgun','laserRifle','smg10','spear']
controls=['socket.'+x for x in ids]
parent=[-1,0,1,2,1,4,5,6,1,8,9,10,0,12,13,14,0,16,17,18]
scene=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=44;scene.frame_start=1
def make(obj):
 scene.collection.objects.link(obj)
 return obj
arm=bpy.data.armatures.new('Standard Human Male')
actor=make(bpy.data.objects.new('Gate · '+key,arm))
actor.show_in_front=False;arm.display_type='STICK'
actor.select_set(True);bpy.context.view_layer.objects.active=actor
bpy.ops.object.mode_set(mode='EDIT')
for i,n in enumerate(names+controls):
 b=arm.edit_bones.new(n)
 m=Matrix(src['bind'][i]) if i<len(names) else Matrix.Identity(4)
 b.head=m.translation
 b.tail=b.head+m.to_3x3()@Vector((0,.12,0))
 b.align_roll(m.to_3x3()@Vector((0,0,1)))
 if i<len(names) and parent[i]>=0:b.parent=arm.edit_bones[names[parent[i]]]
bpy.ops.object.mode_set(mode='OBJECT')
def mesh(name,v,t):
 a=bpy.data.meshes.new(name)
 a.from_pydata(v.tolist(),[],t.tolist());a.update()
 o=make(bpy.data.objects.new(name,a))
 mod=o.modifiers.new('Skin','ARMATURE');mod.object=actor
 mod.use_deform_preserve_volume=name==key and key not in ('Vault','T51b')
 return o
model=mesh(key,src['v'],src['faces']);m=model.data
m.uv_layers.new().data.foreach_set('uv',src['uv'].astype('f').ravel())
m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
mat=bpy.data.materials.new(key+' original albedo');mat.use_nodes=True
nodes=mat.node_tree.nodes
tex=nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(O/(key+'.image')));tex.image.pack()
mat.node_tree.links.new(tex.outputs[0],nodes.get('Principled BSDF').inputs[0]);m.materials.append(mat)
w=src['weights']
if key=='Vault':
 v=src['v'];w[(abs(v[:,0])<.27)&(v[:,2]<1.01),4:12]=0
 w/=w.sum(axis=1,keepdims=True)
for j,n in enumerate(names):
 group=model.vertex_groups.new(name=n)
 for i in np.flatnonzero(w[:,j]):group.add([int(i)],float(w[i,j]),'REPLACE')
for id,control in zip(ids,controls):
 o=mesh(id,takes[id+'0'],takes[id+'1'])
 o.vertex_groups.new(name=control).add(list(range(len(o.data.vertices))),1,'REPLACE')
 colors,idx=np.unique(takes[id+'2'],axis=0,return_inverse=True)
 for r,g,b,s in colors:
  a=bpy.data.materials.new(id+' finish')
  a.diffuse_color=(*(np.array([r,g,b])/255)**2.2,1)
  a.metallic=float(s)/100;o.data.materials.append(a)
 o.data.polygons.foreach_set('material_index',idx.astype('i').ravel())
actor.animation_data_create()
bind=[arm.bones[n].matrix_local.copy() for n in names]
def channels(act,name,values):
 group=act.groups.new(name)
 for j,k in enumerate(['location','rotation_quaternion','scale']):
  if j==2 and name in names:continue
  for col in range(len(values[0][j])):
   fc=act.fcurves.new(data_path='pose.bones["'+name+'"].'+k,index=col,action_group=group.name)
   fc.keyframe_points.add(len(values))
   for i,kf in enumerate(fc.keyframe_points):
    kf.co=(1+i*4,values[i][j][col])
    kf.interpolation='CONSTANT' if k=='scale' else 'BEZIER'
    kf.handle_left_type=kf.handle_right_type='AUTO_CLAMPED'
   fc.update()
for take,track in table.items():
 raw=takes[take]
 act=bpy.data.actions.new(take);act.use_fake_user=True
 for j,n in enumerate(names+controls):
  seq=[]
  for i,frame in enumerate(track):
   if j<len(names):
    par=parent[j]
    z=bind[j].inverted()
    if par>=0:z=z@bind[par]@Matrix(raw[i,par]).inverted()
    pos,rot,scale=(z@Matrix(raw[i,j])).decompose()
   else:
    prop=frame['prop'] if take.startswith(ids[j-len(names)]+'/') else None
    if prop:
     pos=Vector(prop[:3]);rot=Matrix(np.array(prop[3:]).reshape(3,3)).to_quaternion();scale=Vector((1,1,1))
    else:
     pos=Vector((0,0,0));rot=Matrix.Identity(3).to_quaternion();scale=Vector((0,0,0))
   if seq:rot.make_compatible(seq[-1][1])
   seq.append((pos,rot,scale))
  channels(act,n,seq)
actor.animation_data.action=bpy.data.actions['smg10/Fire']
scene.frame_end=33;scene.frame_set(5)
actor['notes']='Select the rig in the Action Editor. Every fourth frame is a baked key. Rung travel, damage masks, blood, light and muzzle effects are separate in the baker and runtime.'
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.shading.color_type='TEXTURE';space.region_3d.view_distance=3.65;space.region_3d.view_location=(0,0,.96)
path=out/(key+'.blend')
bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(path))
actor=bpy.data.objects['Gate · '+key]
scene=bpy.context.scene
err=0
for take,track in table.items():
 actor.animation_data.action=bpy.data.actions[take];actor.update_tag()
 raw=takes[take]
 for i in range(len(track)):
  scene.frame_set(1+4*i)
  actual=np.array([actor.pose.bones[n].matrix for n in names])
  err=max(err,float(abs(actual-raw[i]).max()))
print('Reopened',key,len(table),'actions',sum(map(len,table.values())),'samples, maximum matrix error',err,flush=True)
assert err<.001
