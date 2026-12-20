"""Blender 4.4.3. Editable keys and sockets from exactly the retargeted matrices."""
import bpy,os,sys,numpy as np,json
from mathutils import Matrix,Vector
from pathlib import Path
O=Path(os.environ['O']);out=Path(os.environ['R'])/'actors';out.mkdir(exist_ok=True)
key=sys.argv[-1]
sys.path.insert(0,str(Path(__file__).parent))
src=np.load(O/(key+'-skin.npz'));takes=np.load(O/(key+'-keys.npz'))
table=json.load(open(O/(key+'-motion.json')))
if key=='Vault':
 takes={**dict(takes),**dict(np.load(O/'classic-poses.npz'))}
 table.update(json.load(open(O/'classic.json')))
names=src['names'].tolist()
ids=['pistol','pistol223','plasmaPistol','huntingRifle','smg10','spear']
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
if key=='Vault':
 base=np.load(O/'basis.npy')
 model.data.vertices.foreach_set('co',base.ravel())
 model.shape_key_add(name='R7 basis')
 fit=model.shape_key_add(name='R9 sculpt')
 fit.data.foreach_set('co',src['v'].astype('f').ravel())
 fit.value=1
 # Corrective vectors were inverted through the same weighted bind
 # matrices as the real-time bake. Animate absolute influence per key.
 repair=np.load(O/'sleeve.npz')
 indices=repair['ids'];deltas=repair['offset']
 for k,delta in enumerate(deltas,1):
  name='Sleeve %02d'%k
  block=model.shape_key_add(name=name,from_mix=False)
  block.relative_key=fit
  co=src['v'].copy();co[indices]+=delta
  block.data.foreach_set('co',co.ravel())
  actor[name]=0.
  d=block.driver_add('value').driver
  var=d.variables.new();var.type='SINGLE_PROP';var.name='amount'
  var.targets[0].id=actor;var.targets[0].data_path='["'+name+'"]'
  d.expression='amount'
m.uv_layers.new().data.foreach_set('uv',src['uv'].astype('f').ravel())
m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
mat=bpy.data.materials.new(key+' original albedo');mat.use_nodes=True
nodes=mat.node_tree.nodes
tex=nodes.new('ShaderNodeTexImage')
if key=='Vault':
 mat.name='Indigo and brass'
 def image_node(node,id,x,y,raw=True):
  node.location=(x,y)
  node.image=bpy.data.images.load(str(out.parent/'surfaces'/(id+'.png')))
  node.image.pack();node.image.filepath='//../surfaces/'+id+'.png'
  if raw:node.image.colorspace_settings.name='Non-Color'
  return node
 image_node(tex,'albedo',-590,420,False)
 height=image_node(nodes.new('ShaderNodeTexImage'),'relief',-903,60)
 material=image_node(nodes.new('ShaderNodeTexImage'),'material',-903,-322)
 bump=nodes.new('ShaderNodeBump');bump.location=(-316,0)
 bump.inputs['Strength'].default_value=.56;bump.inputs['Distance'].default_value=.0015
 bsdf=nodes.get('Principled BSDF');links=mat.node_tree.links
 links.new(height.outputs[0],bump.inputs['Height']);links.new(bump.outputs[0],bsdf.inputs['Normal'])
 levels=nodes.new('ShaderNodeValToRGB');levels.location=(-413,-354)
 ramp=levels.color_ramp;ramp.interpolation='CONSTANT'
 ramp.elements[0].color=(.64,.64,.64,1)
 for code,rough in [(40,.44),(70,.51),(100,.39),(130,.47)]:
  ramp.elements.new((code-15)/255).color=(rough,rough,rough,1)
 links.new(material.outputs[0],levels.inputs[0]);links.new(levels.outputs[0],bsdf.inputs['Roughness'])
 nodes.active=tex
else:
 tex.image=bpy.data.images.load(str(O/(key+'.image')));tex.image.pack();tex.image.filepath='//'+key+'.image'
mat.node_tree.links.new(tex.outputs[0],nodes.get('Principled BSDF').inputs[0]);m.materials.append(mat)
w=src['weights']
for j,n in enumerate(names):
 group=model.vertex_groups.new(name=n)
 for i in np.flatnonzero(w[:,j]):group.add([int(i)],float(w[i,j]),'REPLACE')
# Editable, initially hidden alternatives. Use the same modifiers, bones
# and albedo as the undamaged mesh. Activate only for the indicated keys.
for kind in ('Entry','Chest','Chunk'):
 part=np.load(O/(key+'-'+kind+'.npz'))
 obj=mesh('Variant · '+kind,part['v'],part['f'])
 obj.modifiers[0].use_deform_preserve_volume=model.modifiers[0].use_deform_preserve_volume
 geom=obj.data;geom.materials.append(mat)
 uv=np.zeros((len(geom.polygons),3,2),'f');uv[:len(part['uv'])]=part['uv']
 geom.uv_layers.new().data.foreach_set('uv',uv.ravel())
 colors,idx=np.unique(part['c'],axis=0,return_inverse=True)
 for r,g,b,_ in colors:
  finish=bpy.data.materials.new(kind+' lining')
  finish.diffuse_color=(*(np.array([r,g,b])/255)**2.2,1)
  geom.materials.append(finish)
 indices=np.zeros(len(geom.polygons),'i');indices[-len(idx):]=idx.ravel()+1
 geom.polygons.foreach_set('material_index',indices)
 geom.polygons.foreach_set('use_smooth',indices==0)
 weight=part['w']
 for j,n in enumerate(names):
  group=obj.vertex_groups.new(name=n)
  for i in np.flatnonzero(weight[:,j]):group.add([int(i)],float(weight[i,j]),'REPLACE')
 obj.hide_render=True;obj.hide_set(True)
for id,control in zip(ids,controls):
 o=mesh(id,takes[id+'0'],takes[id+'1'])
 o.vertex_groups.new(name=control).add(list(range(len(o.data.vertices))),1,'REPLACE')
 colors,idx=np.unique(takes[id+'2'],axis=0,return_inverse=True)
 for r,g,b,s in colors:
  a=bpy.data.materials.new(id+' finish')
  a.diffuse_color=(*(np.array([r,g,b])/255)**2.2,1)
  a.metallic=float(s)/100;o.data.materials.append(a)
 o.data.polygons.foreach_set('material_index',idx.astype('i').ravel())
# Corrective geometry is built in the actual bind system. Every surface uses
# the same wrist pivot and the same quaternion as the CPU bake.
import hands
handObjects=[]
# Independent weights on the working hand let adjacent shapes blend
# directly without interpolating through unrelated curl indices.
idle='huntingRifle/Idle'
mixes=sorted({f['hands'][0] for f in table[idle]}-{'rest'})
for j,side in [(7,1),(11,-1)]:
 n=names[j];actor.pose.bones[n]['curl']=0.0
 def shape(kind):
  a=hands.spec(key,side,kind)[2]+np.pi/2
  cs,sn=np.cos(a),np.sin(a)
  turn=np.array([[1,0,0],[0,cs,-sn],[0,sn,cs]])
  v,t,c,_=hands.geometry(key,side,kind)
  return v@turn@src['zero'][j,:3,:3]@src['bind'][j,:3,:3].T+src['bind'][j,:3,3],t,c
 v,t,c=shape('rest')
 o=mesh('Palm.'+('R' if side>0 else 'L'),v,t)
 handObjects.append(o.name)
 o.vertex_groups.new(name=n).add(list(range(len(v))),1,'REPLACE')
 o.data.polygons.foreach_set('use_smooth',np.ones(len(t),bool))
 mat=bpy.data.materials.new('Hand finish')
 mat.diffuse_color=(*(np.median(c[:,:3],axis=0)/255)**2.2,1);o.data.materials.append(mat)
 o.shape_key_add(name='Rest',from_mix=False)
 for h,kind in enumerate(hands.kinds[1:],1):
  block=o.shape_key_add(name=kind,from_mix=False)
  block.data.foreach_set('co',shape(kind)[0].astype('f').ravel())
  curve=block.driver_add('value');d=curve.driver
  var=d.variables.new();var.type='SINGLE_PROP';var.name='curl'
  var.targets[0].id=actor;var.targets[0].data_path='pose.bones["'+n+'"]["curl"]'
  d.expression='max(0,1-abs(curl-%d))'%h
  if j==11 and key=='Vault' and kind in ('wipe','loose'):
   actor.pose.bones[n]['sweep']=0.
   actor.pose.bones[n]['pistolIdle']=0.
   for k in ['sweep','pistolIdle']:
    var=d.variables.new();var.type='SINGLE_PROP';var.name=k
    var.targets[0].id=actor;var.targets[0].data_path='pose.bones["'+n+'"]["'+k+'"]'
   d.expression='('+d.expression+')*(1-pistolIdle)+pistolIdle*'+('sweep' if kind=='wipe' else '(1-sweep)')
  if j==7 and kind in mixes:
   actor.pose.bones[n]['flex_'+kind]=0.
   var=d.variables.new();var.type='SINGLE_PROP';var.name='poseWeight'
   var.targets[0].id=actor;var.targets[0].data_path='pose.bones["'+n+'"]["flex_'+kind+'"]'
   d.expression+='+poseWeight'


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
 for m,j in enumerate([7,11]):
  if j==7:
   for kind in mixes:
    fc=act.fcurves.new(data_path='pose.bones["'+names[j]+'"]["flex_'+kind+'"]',action_group=names[j])
    fc.keyframe_points.add(len(track) if take==idle else 1)
    for i,kf in enumerate(fc.keyframe_points):
     kf.co=(1+i*4,float(take==idle and track[i]['hands'][m]==kind))
     kf.interpolation='LINEAR'
    fc.update()
  fc=act.fcurves.new(data_path='pose.bones["'+names[j]+'"]["curl"]',action_group=names[j])
  fc.keyframe_points.add(len(track))
  for i,kf in enumerate(fc.keyframe_points):
   kf.co=(1+i*4,0 if j==7 and take==idle else hands.kinds.index(track[i]['hands'][m]))
   kf.interpolation='CONSTANT'
  fc.update()
 if key=='Vault':
  for field in ['sweep','pistolIdle']:
   fc=act.fcurves.new(data_path='pose.bones["'+names[11]+'"]["'+field+'"]',action_group=names[11])
   fc.keyframe_points.add(len(track) if take=='pistol/Idle' else 1)
   for i,kf in enumerate(fc.keyframe_points):
    kf.co=(1+4*i,float(take=='pistol/Idle' and (field=='pistolIdle' or track[i]['hands'][1]=='wipe')))
    kf.interpolation='LINEAR'
   fc.update()
  for k in range(1,10):
   name='Sleeve %02d'%k
   fc=act.fcurves.new(data_path='["'+name+'"]',action_group='Left sleeve')
   fc.keyframe_points.add(len(track) if take=='pistol/Idle' else 1)
   for i,kf in enumerate(fc.keyframe_points):
    kf.co=(1+4*i,float(i==k))
    kf.interpolation='LINEAR'
   fc.update()
 # Bake the shared elevation channel on the action for orthographic review.
 actor['elevation']=22.5
 curve=act.fcurves.new(data_path='["elevation"]',action_group='Projection')
 for j,row in enumerate(track):
  point=curve.keyframe_points.insert(1+4*j,row.get('elevation',22.5))
  point.interpolation='LINEAR'
from contact_keys import refine
refine(actor,scene,key,names,bind,takes,table)
actor.animation_data.action=bpy.data.actions['smg10/Fire']
scene.frame_end=33;scene.frame_set(5)
if key=='Vault':
 actor.animation_data.action=bpy.data.actions['pistol/Idle']
 scene.frame_end=41;scene.frame_set(1)
actor['notes']='Select the rig in the Action Editor. Every fourth frame is a baked key. Solo Entry on Chest keys 3–6, Chest from 7 or Chunk from 1 without the right hand. Floor, light, debris and muzzle effects are separate.'
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  space=area.spaces.active;space.shading.color_type='TEXTURE';space.region_3d.view_distance=3.65;space.region_3d.view_location=(0,0,.96)
path=out/(key+'.blend')
bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(path))
actor=bpy.data.objects['Gate · '+key]
scene=bpy.context.scene
if key=='Vault':
 assert all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.users)
 fit=bpy.data.objects['Vault'].data.shape_keys.key_blocks['R9 sculpt']
 values=np.empty_like(src['v']);fit.data.foreach_get('co',values.ravel())
 assert fit.value==1 and np.max(abs(values-src['v']))<.000001
 print('Sculpt and packed maps verified',len(values),flush=True)
if key=='Vault':
 expected=np.load(O/'wipe.npy')
 mismatch=0.
 for i in range(11):
  scene.frame_set(1+4*i)
  obj=bpy.data.objects['Vault'].evaluated_get(bpy.context.evaluated_depsgraph_get())
  obj.data.vertices.foreach_get('co',values.ravel())
  mismatch=max(mismatch,np.abs(values-expected[i]).max())
 print('Wipe surface error',float(mismatch),flush=True)
 assert mismatch<.00003
err=0;handErr=0
for take,track in table.items():
 actor.animation_data.action=bpy.data.actions[take];actor.update_tag()
 raw=takes[take]
 for i in range(len(track)):
  scene.frame_set(1+4*i)
  assert abs(actor['elevation']-track[i].get('elevation',22.5))<.00001
  actual=np.array([actor.pose.bones[n].matrix for n in names])
  err=max(err,float(abs(actual-raw[i]).max()))
  deps=bpy.context.evaluated_depsgraph_get()
  for m,j in enumerate([7,11]):
   sign=1 if j==7 else -1
   obj=bpy.data.objects[handObjects[m]].evaluated_get(deps)
   kind=track[i]['hands'][m]
   a=hands.spec(key,sign,kind)[2]+np.pi/2
   cs,sn=np.cos(a),np.sin(a)
   rot=np.array([[1,0,0],[0,cs,-sn],[0,sn,cs]])
   expect=hands.geometry(key,sign,kind)[0]@rot@src['zero'][j,:3,:3]@raw[i,j,:3,:3].T+raw[i,j,:3,3]
   pts=np.empty(expect.shape,'f');obj.data.vertices.foreach_get('co',pts.ravel())
   handErr=max(handErr,float(abs(expect-pts).max()))
print('Hand vertex error',key,handErr,flush=True)
print('Reopened',key,len(table),'actions',sum(map(len,table.values())),'samples, maximum matrix error',err,flush=True)
assert err<.001 and handErr<.001
