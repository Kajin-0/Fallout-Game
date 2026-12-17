# Blender 4.4, follows the standing matrices of each rig. +Y forward.
import bpy,os,sys,json,numpy as np
from math import *
from mathutils import Vector as V, Matrix as M, Quaternion as Q
s=bpy.context.scene
a=next(o for o in s.objects if o.type=='ARMATURE')
key=sys.argv[-1]
names=json.load(open('source13/motion.json'))['names']
def play(act,i):
 a.animation_data.action=act;a.update_tag();s.frame_set(i);bpy.context.view_layer.update()
idle=bpy.data.actions['01 | Standing'];play(idle,1)
B=[a.pose.bones[n] for n in names];rest=[b.bone.matrix_local.copy() for b in B]
p=[b.head.copy() for b in B];base=[b.matrix.to_quaternion() for b in B]
X=lambda d:Q((1,0,0),radians(d))
Y=lambda d:Q((0,1,0),radians(d))
Z=lambda d:Q((0,0,1),radians(d))
I=X(0)
# Per exposure:
# dx, dy, dz (% of hip height), pelvis yaw & bank,
# thorax yaw / extension (+back) / bank (+right),
# R shoulder pitch / elbow flex (>=0) / abduction,
# L shoulder pitch / elbow flex (>=0) / abduction.
# Shoulders are expressed in the thorax frame; elbows hinge around the upper arm.
still=(0,)*14
kick=[
 still,
 (-3, -2, -5,  -4,  -2, -16, -4, -3,  12, 42, 10,  22, 56, 10),
 (-9, -3, -9,  -8,  -5, -28, -5, -6,  18, 62, 14,  30, 78, 14),
 (-15,-2, -7, -12,  -9, -36,  0,-10,  16, 68, 18,  34, 92, 16),
 (-18, 0, -2, -15, -14, -42, 10,-15,   4, 58, 22,  36, 98, 18),
 (-18, 2,  2, -18, -18, -46, 20,-19,  -8, 48, 26,  38,100, 20),
 (-17, 3,  4, -20, -20, -48, 27,-22, -15, 42, 30,  42,102, 22),
 (-17, 2,  2, -18, -18, -45, 22,-20, -14, 44, 28,  42,100, 20),
 (-18, 1, -1, -14, -14, -39, 14,-15,  -6, 52, 24,  38, 96, 18),
 (-17,-1, -5, -10, -10, -31,  5,-10,   6, 60, 20,  32, 88, 16),
 (-14,-2, -8,  -7,  -6, -22, -2, -6,  14, 62, 16,  24, 76, 14),
 (-10,-3, -9,  -5,  -4, -15, -4, -4,  12, 52, 12,  18, 60, 12),
 (-6, -2, -7,  -3,  -2,  -9, -3, -2,   8, 38,  8,  12, 44,  9),
 (-3, -1, -4,  -2,  -1,  -5, -2, -1,   5, 24,  5,   7, 28,  6),
 (-1, -1, -2,  -1,   0,  -2, -1,  0,   2, 10,  2,   3, 12,  3),
 still,
]
# Kicking leg (right): thigh elevation from -Z, shin elevation from -Z, foot pitch, yaw orbit.
# Thigh always leads shin (flex >= 8 deg) for clean athletic extension without hyperextension.
arc={
  3:( 68,  10, -14, -12),
  4:( 98,  40,   8, -14),
  5:(116,  86,  48,   0),
  6:(128, 118,  62,  -8),
  7:(123, 104,  58,   0),
  8:(113,  78,  46,  10),
  9:( 94,  42,   8,   8),
 10:( 64,   8, -12,   4),
}
# Grounded athletic slip/crouch matching Male_T51b_dodge.webp:
# Deep two-knee flexion, upright compact torso, both forearms raised in guard, flat boots.
dodge=[
 (1, -2, -12,  -7, 0, -10, 2, 1,  12,  70, 10,  34,  62, 10),
 (2, -3, -22, -14, 0, -17, 3, 2,  18, 100, 14,  52,  82, 14),
 (2, -4, -24, -15, 0, -18, 4, 3,  20, 104, 15,  55,  86, 15),
 (2, -3, -18, -11, 0, -13, 3, 2,  16,  86, 12,  44,  74, 12),
 (1, -2, -12,  -7, 0,  -8, 2, 1,  12,  62,  9,  30,  54,  9),
 (0, -1,  -6,  -4, 0,  -4, 1, 0,   7,  38,  6,  17,  34,  5),
 (0, -1,  -2,  -1, 0,  -1, 0, 0,   3,  16,  2,   7,  14,  2),
 still,
]
# Front hit (0,1) recoils back with raised defensive arms; rear hit (2,3) pitches forward.
react=[
 (0, -2, -2, 0, 0,  4,  12,  5,  14, 36, 12,  14, 36, 12),
 (0, -4, -4, 0, 0,  7,  23, 10,  26, 56, 16,  26, 56, 16),
 (0,  2, -2, 0, 0, -4, -14, -5,  -8, 20, 11,  -8, 20, 11),
 (0,  4, -4, 0, 0, -7, -28,-10, -18, 32, 15, -18, 32, 15),
]
def pose(data,kind,i):
 dx,dy,dz,yaw,bank,tw,bend,tilt,r,f,spread,l,g,splay=data
 def target(j):
  if kind=='kick' and j==12:
   # Compact weight-shift step of the free foot before lift-off and on recovery.
   step_y=[0, -.04, -.08, 0,0,0,0,0,0,0,0, -.08, -.06, -.04, -.02, 0][i]
   step_x=[0,  .03,  .06, 0,0,0,0,0,0,0,0,  .06,  .04,  .03,  .01, 0][i]
   lift_z=[0, .025,  .00, 0,0,0,0,0,0,0,0,  .00, .022, .016, .006, 0][i]
   return p[j+2]+V((step_x,step_y,lift_z))
  if kind=='dodge' and j==16:
   # Modest athletic front-foot step so the front knee bends deeply (~90 deg) with a flat boot.
   step_y=[.12, .23, .25, .19, .12, .06, .02, 0][i]
   step_x=[-.025,-.05,-.055,-.04,-.025,-.01, 0, 0][i]
   lift_z=[.024, 0, 0, .012, .022, .010, 0, 0][i]
   return p[j+2]+V((step_x,step_y,lift_z))
  return p[j+2]
 P=p[:];R=[I]*20
 def child(j,k,q):
  P[j]=P[k]+R[k]@(p[j]-p[k]);R[j]=q
 P[0]=p[0]+V((dx,dy,dz))*p[0].z*.01;R[0]=Z(yaw)@Y(bank)
 # Limit pelvis lift so grounded legs never over-stretch past ankle reach.
 free=kind=='kick' and i in arc
 for j in ([16] if free else [16,12]):
  u=P[0]+R[0]@(p[j]-p[0])-target(j)
  limb=(p[j+1]-p[j]).length+(p[j+2]-p[j+1]).length
  P[0].z-=max(0,u.z-sqrt(max(0,(limb-.003)**2-u.x**2-u.y**2)))
 child(1,0,Y(tilt)@X(bend)@Z(tw))
 child(2,1,Y(tilt*.65)@X(bend*.55)@Z(tw*.45))
 child(3,2,X(bend*.25 if kind!='dodge' else -bend*.4)@Z(tw*.20))
 # Anatomical shoulder + 1-DOF elbow hinge in the thorax frame (no armpit candy-wrapper twist).
 for j,ang,flex,out,side in [(4,r,f,spread,1),(8,l,g,splay,-1)]:
  child(j,1,R[1])
  sh=R[1]@Y(-out*side)@X(ang)
  child(j+1,j,sh)
  curl=side*(min(28,flex*.28) if kind=='dodge' and side==1 else min(10,flex*.12) if kind=='dodge' else min(22,flex*.22))
  child(j+2,j+1,sh@Z(curl)@X(max(0,flex)))
  child(j+3,j+2,R[j+2]@X(min(14,flex*.12)))
 for j in (12,16):
  child(j,0,I)
  L=p[j+1]-p[j];H=p[j+2]-p[j+1]
  if j==12 and free:
   u,v,w,h=arc[i]
   def joint(vec,ang):
    return Z(h)@X(ang)@vec.rotation_difference(V((0,0,-1)))
   R[j]=joint(L,u);child(j+1,j,joint(H,v))
   child(j+2,j+1,Z(h)@X(w));child(j+3,j+2,R[j+2]);continue
  A=P[j];C=target(j);D=(C-A).normalized();d=(C-A).length
  mid=(L.length_squared-H.length_squared+d*d)/(2*d)
  old=(L+H).normalized();pole=old.rotation_difference(D)@(L-old*L.dot(old)).normalized()
  pivot=([0,2,8,16,26,36,42,36,27,18,11,6,4,2,1,0][i] if j==16 and kind=='kick' else 0)
  spreadK=(1 if j==16 else -1)*max(0,-dz)*(1.2 if kind=='dodge' else 1.5)
  pole=Q(D,radians(-pivot*.65-spreadK))@pole
  K=A+mid*D+sqrt(max(0,L.length_squared-mid*mid))*pole
  R[j]=L.rotation_difference(K-A)@Q(L,radians(-pivot*.38))
  child(j+1,j,H.rotation_difference(C-K)@Q(H,radians(-pivot*.78)))
  foot_yaw=Z(pivot) if kind=='kick' else Z((-6 if j==16 else 4)*abs(dz)/21.0)
  child(j+2,j+1,foot_yaw);child(j+3,j+2,foot_yaw)
 if kind=='down':
  for j in range(20):
   P[j]=V((0,.04,.19 if key=='T51b' else .158))+X(90)@(p[j]-p[0]);R[j]=X(90)
  for j,sg in [(5,1),(9,-1)]:
   R[j]=X(90)@Y(-sg*42)@X(10)
   child(j+1,j,X(90)@Y(-sg*27)@X(12));child(j+2,j+1,R[j+1])
 return [M.LocRotScale(pos,q@b,V((1,1,1))) for pos,q,b in zip(P,R,base)]
def make(kind,rows,num):
 act=bpy.data.actions.new(str(num)+' | '+kind.title());act.use_fake_user=True;a.animation_data.action=act
 prev={}
 for i,data in enumerate(rows):
  W=pose(data,kind,i)
  for j,b in enumerate(B):
   A=W[j]
   if b.parent:
    k=names.index(b.parent.name);A=rest[k]@W[k].inverted()@A
   m=rest[j].inverted()@A;v=m.to_quaternion()
   if j in prev and prev[j].dot(v)<0:v.negate()
   prev[j]=v.copy();b.rotation_mode='QUATERNION';b.rotation_quaternion=v;b.location=m.translation
   for path in ['location','rotation_quaternion']:b.keyframe_insert(data_path=path,frame=1+i*3,group=b.name)
 if kind=='kick':act.pose_markers.new('Contact').frame=19
 for c in act.fcurves:
  for pt in c.keyframe_points:pt.interpolation='LINEAR'
 return act
acts={'kick':make('kick',kick,31),'dodge':make('dodge',dodge,32),'hit':make('hit',react,33),'down':make('down',[still],34),'idle':idle,'walk':bpy.data.actions['11 | Walk - continuous'],'punch':bpy.data.actions['20 | Punch']}
s.render.fps=48;s.frame_end=48
s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.max_bounces=2;s.render.use_persistent_data=True;s.render.film_transparent=True
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
cam=s.camera
dirs={'NE':150,'E':90,'SE':30,'SW':-30,'W':-90,'NW':-150}
def view(d,kind):
 walk=kind in ['walk','idle']
 ppm=164 if key=='T51b' else 179 if kind=='walk' else 170
 off=75 if kind=='down' else 142 if kind in ('punch','walk','idle') else 138
 w,h=(320,368) if walk else (512,416 if kind in ('punch','down') else 480)
 s.render.resolution_x=w;s.render.resolution_y=h
 az=radians(dirs[d]);e=radians(22.5);center=V((0,0,off/(ppm*cos(e))))
 cam.data.ortho_scale=max(w,h)/ppm;cam.location=center+8*V((sin(az)*cos(e),cos(az)*cos(e),sin(e)))
 cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
def snap(kind,i,d,folder):
 view(d,kind)
 out=os.path.abspath(folder+'/'+key+'/'+kind+d+str(i)+'.png')
 s.render.filepath=out;bpy.ops.render.render(write_still=True)
def proxy():
 bpy.ops.object.select_all(action='DESELECT')
 for o in s.objects:
  if o.type!='MESH' or len(o.data.vertices)<6000 or o.hide_render:continue
  o.select_set(True);bpy.context.view_layer.objects.active=o
  dec=o.modifiers.new('Viewport budget','DECIMATE')
  dec.ratio=max(3500/len(o.data.vertices),.095 if key=='T51b' else .25 if key=='Vault' else .13)
  bpy.ops.object.modifier_move_to_index(modifier=dec.name,index=0)
  bpy.ops.object.modifier_apply(modifier=dec.name)
  o.select_set(False)
def fit():
 o=bpy.data.objects['Leather Mk I'];data=np.load('art/fit.npz')
 o.data.vertices.foreach_set('co',data['p'].ravel());o.data.update()
 vg=[g.name for g in o.vertex_groups];o.vertex_groups.clear()
 for n,val in zip(vg,data['w'].T):
  group=o.vertex_groups.new(name=n);q=np.rint(val*1024).astype(int);seq=q.argsort();bounds=np.searchsorted(q[seq],np.arange(1,1026))
  for idx,(lo,hi) in enumerate(zip(bounds,bounds[1:]),1):
   if hi>lo:group.add(seq[lo:hi].tolist(),idx/1024,'REPLACE')
 # The skinned undersuit stays available as a registration layer in this file.
 with bpy.data.libraries.load(os.path.abspath('../lastdraw-15-build/Shift13_Vault.blend')) as (src,dst):
  dst.objects=['Vault 13 | Meshy high detail']
 male=dst.objects[0];s.collection.objects.link(male);male.parent=a
 for m in male.modifiers:
  if m.type=='ARMATURE':m.object=a
 male.name='Vault male | fit reference';male.hide_render=True;male.hide_set(True)
def coordinates(mesh):
 xyz=np.empty(len(mesh.vertices)*3,np.float32);mesh.vertices.foreach_get('co',xyz)
 return xyz.reshape(-1,3)
def inspect_mesh():
 play(acts['kick'],19);dep=bpy.context.evaluated_depsgraph_get()
 o=max((o for o in s.objects if o.type=='MESH' and not o.hide_render),key=lambda o:len(o.data.vertices))
 old=coordinates(o.data);new=coordinates(o.evaluated_get(dep).data)
 e=np.empty(len(o.data.edges)*2,np.int32);o.data.edges.foreach_get('vertices',e)
 u,v=e.reshape(-1,2).T
 length=np.linalg.norm(new[u]-new[v],axis=1);orig=np.linalg.norm(old[u]-old[v],axis=1)
 x,y,z=old[u].T;info={}
 for label,m in [('belt',(z>.86)&(z<1.10)&(abs(x)<.226)),('gloves',(z<1.04)&(z>.68)&(abs(x)>.246)),('armpits',(abs(x)>.14)&(z>1.16)&(z<1.46)),('all',z>-1)]:
  ix=np.where(m)[0];r=ix[np.argmax((length-orig)[ix])]
  info[label]=dict(max_edge_growth_mm=round(float((length-orig)[r]*1000),2),rest_vertex=old[u[r]].round(4).tolist(),p999_mm=round(float(np.percentile(length[ix],99.9)*1000),3))
 json.dump(info,open('proof/'+key+'-stress.json','w'),indent=2)
exec(open('src/belt.py').read())
if key in ('Jacket','Combat'):belt(bpy.data.objects[key])
if key=='Leather':fit()
if 'trial' in sys.argv:
 if key!='T51b':inspect_mesh()
 if key in ('Jacket','Combat'):
  with bpy.data.libraries.load(os.path.abspath('../lastdraw-15-build/Proxy_'+key+'.blend')) as (src,dst):dst.objects=[key]
  low=dst.objects[0];bpy.data.objects.remove(bpy.data.objects[key],do_unlink=True);s.collection.objects.link(low);low.parent=a;belt(low)
  for m in low.modifiers:
   if m.type=='ARMATURE':m.object=a
 else:proxy()
 s.render.resolution_percentage=75
 for k,i in [('kick',2),('kick',4),('kick',6),('kick',7),('dodge',1),('dodge',2),('hit',1)]:
  play(acts[k],3*i+1)
  for d in (['E','SE','SW','W'] if (k,i) in (('kick',6),('dodge',2)) else ['E','SE']):snap(k,i,d,'proof/trial_fix')
 sys.exit(0)
if key!='T51b':inspect_mesh()
play(acts['kick'],1);view('E','kick')
s.render.resolution_percentage=100
s.render.filepath='//preview/frame_'
bpy.context.preferences.filepaths.save_version=0
# Keep a compact action list with the revised kick as the active clip.
for action in list(bpy.data.actions):
 if action.name.startswith('21 |'):bpy.data.actions.remove(action)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('rigs/Rig16_'+key+'.blend'),compress=True)
if 'master' in sys.argv:sys.exit(0)
if key in ('Jacket','Combat'):
 with bpy.data.libraries.load(os.path.abspath('../lastdraw-15-build/Proxy_'+key+'.blend')) as (src,dst):dst.objects=[key]
 low=dst.objects[0];bpy.data.objects.remove(bpy.data.objects[key],do_unlink=True);s.collection.objects.link(low);low.parent=a
 belt(low)
 for m in low.modifiers:
  if m.type=='ARMATURE':m.object=a
else:proxy()
# 7/8 supersampling relative to source, then filter to 5/8 in the game atlas.
s.render.resolution_percentage=88
s.cycles.samples=5
s.render.image_settings.compression=12
records={}
for kind,seq in [('kick',range(16)),('dodge',range(8)),('hit',range(4)),('down',[0])]+([('idle',[0]),('walk',range(1,17)),('punch',range(1,9))] if key=='Leather' else []):
 for i in seq:
  play(acts[kind],2*i-1 if kind=='walk' else 3*i+1)
  records[kind+str(i)]={b.name:list(b.head) for b in B}
  for d in dirs:
   snap(kind,i,d,'art')
json.dump(records,open('proof/'+key+'-bones.json','w'))
