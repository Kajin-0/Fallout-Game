"""Append the run to the packed R9 Vault master. Verify after reopening."""
import bpy,os,sys,numpy as np,json
from mathutils import Matrix,Vector
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import hands
O=Path(os.environ['O']);R=Path(os.environ['R']);proof=R/'proof'
out=R/'actors';out.mkdir(exist_ok=True)
src=np.load(O/'Vault.npz');takes=np.load(proof/'Vault-run.npz')
table={'free':json.load(open(proof/'Vault-run.json'))['free']}
names=src['names'].tolist()
ids=['pistol','pistol223','plasmaPistol','huntingRifle','smg10','spear']
controls=['socket.'+i for i in ids]
parent=[-1,0,1,2,1,4,5,6,1,8,9,10,0,12,13,14,0,16,17,18]
actor=bpy.data.objects['Gate · Vault'];scene=bpy.context.scene
bind=[actor.data.bones[n].matrix_local.copy() for n in names]
def channel(act,group,path,index,values,hold=False):
 f=act.fcurves.new(data_path=path,index=index,action_group=group)
 for i,value in enumerate(values):
  k=f.keyframe_points.insert(1+2*i,float(value),options={'FAST'})
  k.interpolation='CONSTANT' if hold else 'BEZIER'
  k.handle_left_type=k.handle_right_type='AUTO_CLAMPED'
 f.update()
 if len(values)>1:f.modifiers.new('CYCLES')
for item,marks in table.items():
 act=bpy.data.actions.new(item+'/Run');act.use_fake_user=True
 raw=takes[item+'_mat'];props=takes[item+'_props']
 for j,n in enumerate(names+controls):
  seq=[]
  for i in [*range(20),0]:
   if j<len(names):
    par=parent[j];z=bind[j].inverted()
    if par>=0:z=z@bind[par]@Matrix(raw[i,par]).inverted()
    pos,rot,scale=(z@Matrix(raw[i,j])).decompose()
   elif ids[j-len(names)]==item:
    pos=Vector(props[i,:3]);rot=Matrix(props[i,3:].reshape(3,3)).to_quaternion();scale=Vector((1,1,1))
   else:
    pos=Vector((0,0,0));rot=Matrix.Identity(3).to_quaternion();scale=Vector((0,0,0))
   if seq:rot.make_compatible(seq[-1][1])
   seq.append((pos,rot,scale))
  for m,k in enumerate(['location','rotation_quaternion','scale']):
   if m==2 and j<len(names):continue
   for col in range(len(seq[0][m])):
    channel(act,n,'pose.bones["'+n+'"].'+k,col,[v[m][col] for v in seq],m==2)
 for m,j in enumerate([7,11]):
  n=names[j];base='pose.bones["'+n+'"]'
  channel(act,n,base+'["curl"]',0,[hands.kinds.index(marks[i]['hands'][m]) for i in [*range(20),0]],True)
  for key in actor.pose.bones[n].keys():
   if key.startswith('flex_') or key in ('pistolIdle','sweep'):channel(act,n,base+'["'+key+'"]',0,[0])
 for j in range(1,10):channel(act,'Left sleeve','["Sleeve %02d"]'%j,0,[0])
 channel(act,'Projection','["elevation"]',0,[22.5])
scene.frame_start=1;scene.frame_end=40
seconds=10*.255*214*.94*127.5/232.5*.18/84
scene.render.fps=66;scene.render.fps_base=66*seconds/40
actor.animation_data.action=bpy.data.actions['free/Run']
actor['Run guide']='1–40 loop. Odd frames are runtime samples. Frames 1, 5, 9 ... 37 are reference keys. Frame 41 closes the curves outside playback. In-place, +Y forward, 2.55 metres per cycle. Other R9 actions retain their own timing.'
scene.frame_set(1)
for mark in list(scene.timeline_markers):scene.timeline_markers.remove(mark)
for i,name in enumerate(['Right load','Push','Release','Split','Left strike','Left load','Push','Release','Split','Right strike']):scene.timeline_markers.new(name,frame=1+i*4)
bpy.context.preferences.filepaths.save_version=0
path=out/'Vault.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(path))
actor=bpy.data.objects['Gate · Vault'];scene=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.users)
assert actor.animation_data.action.name=='free/Run'
verts=np.load(O/'reference-skin.npy');values=np.empty_like(verts[0])
body=hand=pose=socket=0.
for item,marks in table.items():
 raw=takes[item+'_mat'];props=takes[item+'_props']
 actor.animation_data.action=bpy.data.actions[item+'/Run'];actor.update_tag()
 for i in range(21):
  scene.frame_set(1+2*i);k=i%20
  actual=np.array([actor.pose.bones[n].matrix for n in names])
  pose=max(pose,float(np.abs(actual-raw[k]).max()))
  deps=bpy.context.evaluated_depsgraph_get()
  if item=='free':
   obj=bpy.data.objects['Vault'].evaluated_get(deps);obj.data.vertices.foreach_get('co',values.ravel())
   body=max(body,float(np.abs(values-verts[k]).max()))
  else:
   sock=np.array(actor.pose.bones['socket.'+item].matrix)
   socket=max(socket,float(np.abs(np.r_[sock[:3,3],sock[:3,:3].ravel()]-props[k]).max()))
  for m,j in enumerate([7,11]):
   side=1 if j==7 else -1
   obj=bpy.data.objects[['Palm.R','Palm.L'][m]].evaluated_get(deps)
   kind=marks[k]['hands'][m]
   a=hands.spec('Vault',side,kind)[2]+np.pi/2
   cs,sn=np.cos(a),np.sin(a)
   rot=np.array([[1,0,0],[0,cs,-sn],[0,sn,cs]])
   expected=hands.geometry('Vault',side,kind)[0]@rot@src['zero'][j,:3,:3]@raw[k,j,:3,:3].T+raw[k,j,:3,3]
   points=np.empty(expected.shape,'f');obj.data.vertices.foreach_get('co',points.ravel())
   hand=max(hand,float(abs(expected-points).max()))
report=dict(actions=len(table),closureFrame=41,playback=[1,40],seconds=seconds,body=body,hands=hand,matrices=pose,sockets=socket,packed=True)
print(report,flush=True)
assert max(body,hand,pose,socket)<.00003
(proof/'reopen.json').write_text(json.dumps(report,indent=2))
