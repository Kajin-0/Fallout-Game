# Retarget only the Vault left sweep to the standing skeleton of each suit.
from mathutils import Matrix as M
exec(open('../../lastdraw-20/src/render.py').read().split('def ground():')[0])
names=json.load(open('../../lastdraw-20/motion.json'))['names']
motion=json.load(open('../../lastdraw-17/unarmed/proof/solution.json'))['Kick']
play('01',1)
B=[arm.pose.bones[n] for n in names]
idle=[b.matrix.copy() for b in B]
a=bpy.data.actions.new('41 | Left sweep')
arm.animation_data.action=a
for i,(p,R) in enumerate(zip(motion['p'],motion['R'])):
 W=[]
 for j,b in enumerate(B):
  ref=idle[j]
  t=V(p[j])
  if skin=='T51b':
   if b.parent:
    k=names.index(b.parent.name)
    t=W[k]@idle[k].inverted()@ref.translation
   else:t=ref.translation+t-V(motion['p'][-1][0])
  W.append(M.Translation(t)@(M(R[j])@ref.to_3x3()).to_4x4())
 # Register the supporting foot without introducing any scale into the chain.
 if skin=='T51b':
  correction=idle[14].translation-W[14].translation
  for m in W:m.translation+=correction
 for j,b in enumerate(B):
  w=W[j]
  if b.parent:w=b.parent.bone.matrix_local@W[names.index(b.parent.name)].inverted()@w
  m=b.bone.matrix_local.inverted()@w
  b.rotation_mode='QUATERNION';b.rotation_quaternion=m.to_quaternion();b.location=m.translation
  for path in ['location','rotation_quaternion']:b.keyframe_insert(data_path=path,frame=i+1,group=b.name)
for fc in a.fcurves:
 for pt in fc.keyframe_points:pt.interpolation='CONSTANT'
assert len(motion['p'])==16
contact=[]
for i in [6,5,7,0,15,1,2,3,4,8,9,10,11,12,13,14]:
 arm.update_tag();scene.frame_set(i+1);bpy.context.view_layer.update()
 if i==6:
  assert B[18].head.z>B[14].head.z+.9
  print('SWEEP',skin,list(B[18].head),list(B[14].head),flush=True)
 for d in [1,2,3,4,0,5]:
  expose('kick',d,i,(384,320,246.25,102.5 if skin=='T51b' else 106.25))
  if i==6:
   v=scene.camera.matrix_world.inverted()@arm.matrix_world@B[19].tail
   h=(102.5 if skin=='T51b' else 106.25*.94)*1.6/310
   contact.append([d,abs(v.x*h),(v.y*h+(246.25-160)*h/(102.5 if skin=='T51b' else 106.25))])
json.dump(sorted(contact),open('art/'+skin+'.json','w'))
