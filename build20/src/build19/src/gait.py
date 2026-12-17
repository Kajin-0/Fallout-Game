# Bend the stance leg while preserving ankle attitude, add a forward trunk and a looser arm swing.
from math import sqrt,cos,sin
angles=[(5,22),(-5,5),(-16,-7),(-7,4),(4,19),(12,32),(17,43),(11,28)]
bones=[arm.pose.bones[n] for n in names]
def refresh():bpy.context.view_layer.update()
def turn(j,q):
 b=bones[j];m=b.matrix.copy();b.matrix=M.LocRotScale(m.translation,q@m.to_quaternion(),V((1,1,1)));refresh()
def tilt(j,ang):turn(j,Q((1,0,0),radians(ang)))
def direct(j,target):
 delta=bones[j+1].head-bones[j].head
 turn(j,delta.rotation_difference(target))
poses=[]
for i in range(8):
 play('10',1+4*i)
 old=[b.matrix.copy() for b in bones]
 arm.animation_data.action=None
 m=old[0].copy();m.translation.y-=.012;m.translation.z-=[.040,.028,.006,.038,.043,.028,.005,.039][i]
 bones[0].matrix=m;refresh()
 for j in (12,16):
  A=bones[j].head.copy();B=old[j+1].translation;C=old[j+2].translation
  L=(B-old[j].translation).length;R=(C-B).length
  C.y=(C.y+.044)*.89-.052
  D=C-A;u=D.normalized();d=min(D.length,L+R-.0002)
  mid=(d*d+L*L-R*R)/(2*d);v=V((.085 if j==12 else -.085,1,0));v=(v-u*v.dot(u)).normalized()
  direct(j,u*mid+v*sqrt(max(0,L*L-mid*mid)));direct(j+1,C-bones[j+1].head)
  m=old[j+2].copy();m.translation=bones[j+2].head;bones[j+2].matrix=m;refresh()
 tilt(1,-[7,8,9,8,7,9,10,9][i]);tilt(3,4)
 for j,sg,off in [(5,1,0),(9,-1,4)]:
  ph=(i+off)%8
  hi,lo=angles[ph]
  if sg<0:hi+=2;lo+=3
  for joint,a in [(j,hi),(j+1,lo)]:
   a=radians(a);direct(joint,V((sg*(.128 if joint==j else -.03),sin(a),-cos(a))))
  turn(j+2,old[j+1].to_quaternion()@old[j+2].to_quaternion().inverted())
 mesh=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
 raw=np.empty((len(mesh.vertices),3),'f');mesh.vertices.foreach_get('co',raw.ravel())
 m=bones[0].matrix.copy();assert np.isfinite(raw).all();m.translation.z-=float(raw[:,2].min());bones[0].matrix=m;refresh()
 poses.append([b.matrix_basis.copy() for b in bones])
act=bpy.data.actions.new('19 | Wrapped boots - eight exposures');act.use_fake_user=True
arm.animation_data.action=act
prev={}
for i,pose in enumerate(poses+poses[:1]):
 for j,b in enumerate(bones):
  b.rotation_mode='QUATERNION'
  b.matrix_basis=pose[j]
  if j in prev and prev[j].dot(b.rotation_quaternion)<0:b.rotation_quaternion.negate()
  prev[j]=b.rotation_quaternion.copy()
  for key in ('location','rotation_quaternion','scale'):b.keyframe_insert(data_path=key,frame=i*4+1,group=b.name)
scene.render.fps=50
play('19',1)
