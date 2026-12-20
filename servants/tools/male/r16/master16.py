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
rig=objects['Gate · Vault']
with bpy.data.libraries.load(str(O/'donor.blend'),link=False) as (source,dest):
 clips=list(source.actions)
 dest.actions=clips.copy()
for name,new in zip(clips,dest.actions):
 old=bpy.data.actions[name]
 old.user_remap(new)
 bpy.data.actions.remove(old)
 new.name=name
 new.use_fake_user=True
assert len(clips)==15
for kind in ['Vault','Entry','Chest','Chunk']:
 main=kind=='Vault'
 obj=objects[kind if main else 'Variant · '+kind]
 keys=obj.data.shape_keys.key_blocks
 original=keys['R15 · Front rise']
 part=src if main else np.load(O/('Vault-'+kind+'.npz'))
 v=part['v'];w=part['weights' if main else 'w'];old=coords(original)
 changed=(np.linalg.norm(v-old,axis=1)>1e-6)
 print(kind,len(v),sum(changed),np.max(abs(v-old)),flush=True)
 assert not changed[old[:,2]>1.05].any()
 new=obj.shape_key_add(name='R16 · Elastic inseam',from_mix=False)
 new.relative_key=original;new.data.foreach_set('co',v.astype('f').ravel());new.value=1.
 names=src['names'].tolist()
 dw=w-weights(obj,names)
 for j,n in enumerate(names):
  group=obj.vertex_groups[n]
  ids=np.flatnonzero(dw[:,j])
  for i in ids:group.add([int(i)],float(w[i,j]),'REPLACE')
 assert np.max(abs(weights(obj,names)-w))<1.e-6

import json
table=json.load(open(O/'Vault-motion.json'))
for j,side in [(7,1),(11,-1)]:
 obj=objects['Palm.'+('R' if side==1 else 'L')]
 n=names[j]
 # Discrete curl channels retain R15's indices. Flex channels crossfade
 # only adjacent grips in the working cycle and the four receiver poses.
 for h,kind in enumerate(hands.kinds[1:],1):
  a=hands.spec('Vault',side,kind)[2]+np.pi/2
  cs,sn=np.cos(a),np.sin(a)
  turn=np.array([[1,0,0],[0,cs,-sn],[0,sn,cs]])
  v=hands.geometry('Vault',side,kind)[0]@turn@src['zero'][j,:3,:3]@src['bind'][j,:3,:3].T+src['bind'][j,:3,3]
  block=obj.data.shape_keys.key_blocks.get(kind)
  if block is None:
   block=obj.shape_key_add(name=kind,from_mix=False)
   d=block.driver_add('value').driver
   var=d.variables.new();var.type='SINGLE_PROP';var.name='curl'
   var.targets[0].id=rig;var.targets[0].data_path='pose.bones["'+n+'"]["curl"]'
   d.expression='max(0,1-abs(curl-%d))'%h
  block.data.foreach_set('co',v.astype('f').ravel())
  if kind not in (('stock','catch','transfer') if side==1 else ('open','under-')):continue
  curve=next(fc for fc in obj.data.shape_keys.animation_data.drivers if fc.data_path==block.path_from_id('value'))
  d=curve.driver
  var=d.variables.new();var.type='SINGLE_PROP';var.name='seat'
  dp='pose.bones["'+n+'"]["flex_'+kind+'"]'
  rig.pose.bones[n]['flex_'+kind]=0.
  var.targets[0].id=rig;var.targets[0].data_path=dp
  d.expression+='+seat'
  for act in bpy.data.actions:
   if act.fcurves.find(dp):continue
   fc=act.fcurves.new(data_path=dp,action_group=n)
   fc.keyframe_points.insert(1,0.)
from r14.brace import brace as support
support(rig,names,takes,scene,table)
from r16.seat import brace
brace(rig,names,takes,scene,table)
bpy.data.texts['Read me'].write('\nR16 · Elastic inseam is relative to R15. The paired pelvis and femur weights are in Vault-R16.npz. Rifle stops use flex channels on both palms, in load, roll and reseat order. Scrub at 1, 5, 9, 13 for game keys.')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(F/'cast.blend'),compress=True)
print('Saved',len(bpy.data.actions))
