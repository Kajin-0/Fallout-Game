"""Maintain rigid contact through quarter samples of the support, pistol grip and low carry."""
def brace(rig,names,takes,scene,table):
 import bpy
 from mathutils import Matrix
 def at(j):return rig.pose.bones[names[j]]
 def world(j):return at(j).matrix
 def rest(j):return rig.data.bones[names[j]].matrix_local
 home=rig.animation_data.action
 for name in table:
  weapon,clip=name.split('/')
  if weapon=='pistol' and clip in ('High','Low','Walk','Idle','Equip'):
   grips=[(5,0)]
  elif name=='huntingRifle/Walk':
   grips=[(5,0)]
  elif name=='huntingRifle/Idle':
   grips=[(5,0),(9,1)]
  elif weapon=='huntingRifle' and clip.startswith('Stop'):
   grips=[(5,0),(9,1)]
  else:continue
  rig.animation_data.action=bpy.data.actions[name];rig.update_tag()
  plan=[]
  frames=table[name];raw=takes[name]
  def relative(i,wrist):
   p=frames[i]['prop']
   T=Matrix([p[3:6],p[6:9],p[9:12]]).to_4x4()
   T.translation=p[:3]
   return T.inverted()@Matrix(raw[i,wrist].tolist())
  for i in range(len(frames)-1):
   if not frames[i]['prop'] or not frames[i+1]['prop']:continue
   for j,h in grips:
    inspection=clip=='Idle' and weapon=='huntingRifle' and j==5
    if inspection and i not in (2,5,6,7,8,11):continue
    if clip.startswith('Stop') and j==9 and i<1:continue
    for n in range(1,4):
     frame=4*i+n+1;scene.frame_set(frame)
     socket=rig.pose.bones['socket.'+weapon].matrix.copy()
     # Curl selectors change on stored keys. Keep the matching grip axis
     # through that interval, interpolating only within the same grasp.
     previous=relative(i,j+2)
     if inspection:
      # Flex curves mix the inspection shapes continuously. Follow the
      # stock, only lifting the pads to pass the rail and chamber.
      previous=previous.lerp(relative(i+1,j+2),n/4)
      previous.translation.z+=.001*{2:2,5:2,6:12,7:8,8:4,11:-2}[i]*n*(4-n)/4
     elif frames[i]['hands'][h]==frames[i+1]['hands'][h]:
      previous=previous.lerp(relative(i+1,j+2),n/4)
     target=socket@previous
     if clip.startswith('Stop') and j==9 and i==1:
      # Approach from under the wood while the palm is still open.
      target=world(j+2).copy()
      target.translation-=socket.to_3x3().col[2]*(.060*n*(4-n)/4)

     start,mid,end=[world(k).translation.copy() for k in range(j,j+3)]
     axis=(target.translation-start).normalized()
     u=mid-start;v=end-mid
     pole=(u-axis*axis.dot(u)).normalized()
     a=u.length;b=v.length
     dist=max(abs(a-b)+.001,min((target.translation-start).length,a+b-.0001))
     s=(a*a+dist*dist-b*b)/(2*dist)
     bend=s*axis+max(0,a*a-s*s)**.5*pole
     rotation=(u.rotation_difference(bend)@world(j).to_quaternion(),
               v.rotation_difference(dist*axis-bend)@world(j+1).to_quaternion(),target.to_quaternion())
     parent=world(j-1).to_quaternion()
     for k,q in enumerate(rotation,j):
      base=(rest(k-1).inverted()@rest(k)).to_quaternion()
      key=base.inverted()@parent.inverted()@q
      key.make_compatible(at(k).rotation_quaternion)
      plan.append((k,frame,key));parent=q
  for j,f,val in plan:
   bone=at(j);bone.rotation_quaternion=val
   bone.keyframe_insert(data_path='rotation_quaternion',frame=f,group=bone.name)
 rig.animation_data.action=home;rig.update_tag();scene.frame_set(1)
