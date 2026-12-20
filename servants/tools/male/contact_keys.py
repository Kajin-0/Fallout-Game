"""Insert editable contact corrections between the original four-frame samples."""
from mathutils import Vector, Matrix
import bpy, numpy as np
from math import sqrt
def refine(actor,scene,skin,names,bind,takes,table):
 def pb(j):return actor.pose.bones[names[j]]
 def bone(j):return pb(j).matrix.copy()
 def floor(name):
  v=bpy.data.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices
  a=np.empty((len(v),3),'f');v.foreach_get('co',a.ravel())
  return float(a[:,2].min())
 def insert(b,field,frame,value):
  setattr(b,field,value)
  b.keyframe_insert(data_path=field,frame=frame,group=b.name)
 def project(raw,i,t,j):
  a,b=Matrix(raw[i,j]),Matrix(raw[i+1,j])
  return a.translation.lerp(b.translation,t),a.to_quaternion().slerp(b.to_quaternion(),t)
 def solve(raw,i,t,j,wrist=None):
  # Interpolate the endpoint in actor space. A local Bezier through the
  # two folded limbs would otherwise take the ankle well below the floor.
  a,b,c=[bone(k) for k in range(j,j+3)]
  root=a.translation
  knee,_=project(raw,i,t,j+1)
  goal,end=project(raw,i,t,j+2) if wrist is None else wrist
  ab=b.translation-root;bc=c.translation-b.translation
  u=(goal-root).normalized()
  pole=knee-root
  pole=(pole-u*u.dot(pole)).normalized()
  l,m=ab.length,bc.length
  d=min(l+m-.0006,max(abs(l-m)+.02,(goal-root).length))
  along=(l*l-m*m+d*d)/(2*d)
  mid=u*along+pole*sqrt(max(0,l*l-along*along))
  upper=ab.rotation_difference(mid)@a.to_quaternion()
  lower=bc.rotation_difference(u*d-mid)@b.to_quaternion()
  par=j-1 if j<12 else 0
  p=bone(par).to_quaternion()
  changes=[]
  for k,world in zip(range(j,j+3),(upper,lower,end)):
   rest=(bind[par].inverted()@bind[k]).to_quaternion()
   local=rest.inverted()@p.inverted()@world
   local.make_compatible(pb(k).rotation_quaternion)
   changes.append((pb(k),'rotation_quaternion',local))
   par,p=k,world
  return changes
 offset=bind[0].to_3x3().inverted()
 for clip,frames in table.items():
  if len(frames)<2 or clip in ('body/Climb','body/LadderIn','body/LadderOut'):continue
  act=bpy.data.actions[clip]
  actor.animation_data.action=act;actor.update_tag()
  raw=takes[clip];steps=[(i,r/4,1+4*i+r) for i in range(len(frames)-1) for r in (1,2,3)]
  planned=[]
  # Swing the recovering shoe while the opposite knee, palms or back
  # support the body. Keep the ground and the original plate times fixed.
  swing={('body/RiseBack',0,12):.041,('body/RiseBack',0,16):.053,
         ('body/RiseBack',1,16):.038,('body/RiseChest',1,16):.052,
         ('body/RiseChest',4,16):.045,('body/Chunk',11,16):.054,
         ('body/Forward',4,12):.056}
  thrust=clip in ('spear/Thrust','spear/Low','spear/Near')
  rise=clip in ('body/RiseChest','body/RiseBack')
  if thrust or rise or clip in ('body/Chunk','body/Forward'):
   for i,t,frame in steps:
    scene.frame_set(frame)
    for j in (12,16,5,9):
     if j<12 and (not rise or 'brace' not in (frames[i]['hands'][(j-5)//4],frames[i+1]['hands'][(j-5)//4])):continue
     height=swing.get((clip,i,j),0.)
     if not (rise or thrust or height):continue
     target=None
     if height:
      pos,turn=project(raw,i,t,j+2)
      pos.z+=height*4*t*(1-t)
      target=pos,turn
     for b,f,x in solve(raw,i,t,j,target):planned.append((b,f,frame,x))
   for args in planned:insert(*args)
  # Measure the evaluated skin, including corrected hand shapes. Leave the
  # airborne portion of an impact alone. Root and socket travel together.
  changes=[]
  for i,t,frame in steps:
   scene.frame_set(frame)
   # Contact uses the actual skin visible on this sample. Do not let the
   # absent hand or an intact flank push the damaged mesh off the ground.
   surface=skin
   if clip=='body/Chest' and i>=3:surface='Variant · '+('Entry' if i<7 else 'Chest')
   if clip=='body/Chunk' and i>=1:surface='Variant · Chunk'
   if surface!=skin:
    bpy.data.objects[surface].hide_set(False)
    bpy.context.view_layer.update()
   z=min(floor(surface),floor('Palm.L'))
   if surface!='Variant · Chunk':z=min(z,floor('Palm.R'))
   if surface!=skin:bpy.data.objects[surface].hide_set(True)
   if clip=='body/Chest' and 9<=i<=11:
    arc=[0,.364,.165,0]
    z-=((1-t)*arc[i-9]+t*arc[i-8])*(1.09 if skin=='T51b' else 1)
   elif clip=='body/Forward' and i==2:
    # The planted leg releases on the way to the chest impact.
    z=min(z-.068*4*t*(1-t),0)
   elif clip=='body/Back' and i==1:
    z=min(0,z)
   correction=Vector((0,0,-z))
   changes.append((pb(0),'location',frame,pb(0).location+offset@correction))
   if frames[i]['prop'] and frames[i+1]['prop']:
    sock=actor.pose.bones['socket.'+clip.split('/')[0]]
    # Preserve wrist-to-grip spacing even during a large swing.
    inspection=clip=='huntingRifle/Idle'
    target,anchor=('support',11) if inspection else ('grip',7)
    def relative(k):
     p=Vector(frames[k]['points'][target])
     prop=frames[k]['prop']
     return Matrix(raw[k,anchor]).inverted()@p,Matrix(np.array(prop[3:]).reshape(3,3)).transposed()@(p-Vector(prop[:3]))
    if all(target in f['points'] for f in frames[i:i+2]):
     a,b=relative(i);c,d=relative(i+1)
     origin=bone(anchor)@a.lerp(c,t)-sock.matrix.to_quaternion()@b.lerp(d,t)
    else:origin=sock.location.copy()
    if inspection:
     # Keep the left hand under the fore-end. Interpolate the right
     # wrist in the rigid stock frame and arc around the receiver.
     def grip_frame(k):
      p=frames[k]['prop']
      m=Matrix(np.array(p[3:]).reshape(3,3)).to_4x4()
      m.translation=Vector(p[:3])
      return m.inverted()@Matrix(raw[k,7])
     w=grip_frame(i).lerp(grip_frame(i+1),t)
     outward,lift={0:(.114,.014),1:(.018,.082),10:(.055,.081),
                   11:(.019,.009),12:(.036,.024),13:(.122,.014)}.get(i,(0,.035 if i in (6,8,9) else .014))
     arc=Vector((outward,0,lift))*(4*t*(1-t))
     orient=sock.matrix.to_quaternion()
     wrist=(origin+orient@(w.translation+arc),orient@w.to_quaternion())
     for b0,f0,x0 in solve(raw,i,t,5,wrist):changes.append((b0,f0,frame,x0))
    changes.append((sock,'location',frame,origin+correction))
  for args in changes:insert(*args)
  actor.update_tag()
