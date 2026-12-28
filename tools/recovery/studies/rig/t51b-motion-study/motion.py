"""Blender 4.3.2. Run in a working directory containing Base.blend + views.json + T51b_ref.webp."""
import bpy,math,json,sys,os
from pathlib import Path
from mathutils import Vector, Matrix
import numpy as np
from math import radians as rad
out=Path.cwd()
scene=bpy.context.scene
rig,=[o for o in scene.objects if o.type=='ARMATURE']
P=rig.pose.bones
K=tuple(range(1,33,4))
yaw=dict(zip('NE E SE SW W NW'.split(),[150,90,30,-30,-90,-150]))
marks=json.loads(bpy.data.texts['Floor marks.json'].as_string())
def aim(d):
 rig.rotation_euler.z=rad(yaw[d])
 x,y=marks[d]; rig.location=(-x/104,y/(104*math.sin(math.pi/8)),0)
 bpy.context.view_layer.update()
def frame(f):
 scene.frame_set(math.floor(f),subframe=f%1)
def mats(f):
 frame(f);return np.array([np.array(b.matrix) for b in P])
def active(act):
 rig.animation_data.action=act
 bpy.context.view_layer.update()
def cyclic(src):
 a=src.copy();a.name="B • Walk | continuous • 640 ms"
 a.use_fake_user=True
 for curve in a.fcurves:
  pts=curve.keyframe_points
  assert [k.co.x for k in pts]==list(K)
  vals=[k.co.y for k in pts]
  # Monotone piecewise cubic with periodic boundary values. Use the
  # harmonic mean of secant slopes, flattening strictly local extrema.
  pts.insert(33,vals[0])
  for i,k in enumerate(pts):
   v=vals[i%8];l=v-vals[(i-1)%8];r=vals[(i+1)%8]-v
   slope=0 if l*r<=0 else 2*l*r/(l+r)
   k.interpolation='BEZIER';k.handle_left_type=k.handle_right_type='FREE'
   k.handle_left=(k.co.x-4/3,v-slope/3);k.handle_right=(k.co.x+4/3,v+slope/3)
  curve.update();curve.modifiers.new('CYCLES')
 return a
def tread(side,dg):
 bottom=10.
 for o in boots[side]:
  ob=o.evaluated_get(dg)
  a=np.empty(len(ob.data.vertices)*3,dtype=np.float32);ob.data.vertices.foreach_get("co",a)
  z=a.reshape(-1,3)@np.array(ob.matrix_world)[2,:3]+ob.matrix_world[2][3]
  bottom=min(bottom,float(z.min()))
 return bottom
def contacts(a):
 # Evaluate both soles at 200 Hz. Project only vertical ankle targets onto
 # support height, leaving original source poses and orientation untouched.
 active(a)
 curves=[a.fcurves.find('pose.bones["IK.'+side+'"].location',index=2) for side in 'RL']
 for s in 'RL':
  assert (P['IK.'+s].bone.matrix_local.to_3x3()@Vector((0.,0.,1.))).z>.999999
 times=[1+i*.25 for i in range(129)]
 schedule=[]
 for f in times:
  frame(f)
  dg=bpy.context.evaluated_depsgraph_get()
  z=[tread(s,dg) for s in 'RL']
  # Exclude the eight reference instants and their closure. Ease contact corrections
  # toward zero on approach to each preserved sample. Hold a single support sole in
  # the two crossover intervals. Apply clearance to both soles throughout the swing.
  adj=[max(0,.00004-v) for v in z]
  if (f-1)%4==0: adj=[0.,0.]
  else:
   i=0 if 7<=f<19 else 1
   if min(z)>.001:
    i=int(z[0]>z[1])
    adj[i]=.00075-z[i]
  schedule.append([c.evaluate(f)+b for c,b in zip(curves,adj)])
 for j,c in enumerate(curves):
  c.keyframe_points.clear()
  c.keyframe_points.add(len(times))
  for f,k,p in zip(times,c.keyframe_points,schedule):
   k.co=(f,p[j]);k.interpolation='LINEAR'
  c.update()

def neutral(spread=.282,stagger=-.039,out=18.2,arm=-12,elbow=26.,lean=3.2,plate=0):
 a=bpy.data.actions.new("C • Relaxed | six-view check");a.use_fake_user=True;active(a)
 def loc(b,pos):
  b=P[b];b.location=b.bone.matrix_local.to_3x3().inverted()@(Vector(pos)-b.bone.head_local)
  b.keyframe_insert('location',frame=1,group=b.name)
 def rot(b,x=0,y=0,z=0):
  b=P[b];b.rotation_euler=tuple(map(rad,[x,y,z]));b.keyframe_insert('rotation_euler',frame=1,group=b.name)
 loc('pelvis',(0,0,.982));rot('pelvis');rot('torso',-lean);rot('neck',2);rot('head',-.7)
 for side,j in [('R',1),('L',-1)]:
  b=lambda name:name+'.'+side
  loc(b('IK'),(j*spread,j*stagger-.026,.12));rot(b('IK'),0,0,-j*18)
  loc(b('pole'),(j*.68,.92,.53));rot(b('toe'));rot(b('clavicle'))
  rot(b('arm'),arm,0,-j*out);rot(b('forearm'),elbow,j*3,j*10)
  rot(b('hand'),-4,j*2,j*4);rot(b('plate'),.17*arm,-j*(1+.17*(out-12)+plate),0)
 frame(1);return a
def configure():
 r=scene.render;r.resolution_percentage=100;r.resolution_x=400;r.resolution_y=340
 r.image_settings.file_format="PNG";r.image_settings.color_mode="RGBA";r.image_settings.color_depth='8';r.image_settings.compression=15
 r.use_motion_blur=False;r.film_transparent=True;r.use_persistent_data=True
 r.fps=50;r.fps_base=1;r.threads_mode='FIXED';r.threads=7
 scene.cycles.samples=40;scene.cycles.use_denoising=False;scene.cycles.use_preview_denoising=False;scene.view_layers[0].cycles.use_denoising=False;scene.cycles.use_animated_seed=False
 scene.cycles.use_adaptive_sampling=False;scene.cycles.seed=7
 r.filepath='//plates/'
def render(name):
 scene.render.filepath=str(out/'plates'/(name+'.png'))
 bpy.ops.render.render(write_still=True)
def verify(source,film):
 active(source);m0=np.array([mats(f) for f in K]);active(film)
 m1=np.array([mats(f) for f in K])
 diff=float(np.max(abs(m0-m1)));assert diff<.0001,diff
 loop=float(np.max(abs(mats(33)-mats(1))));assert loop<.0001,loop
 samples=[]
 for f in range(1,33):
  frame(f)
  stretch=max(abs(b.length-b.bone.length)for b in P)
  miss=max((P["IK."+s].head-P["foot."+s].head).length for s in 'LR')
  floor=[]
  dg=bpy.context.evaluated_depsgraph_get()
  floor=[round(tread(side,dg),6) for side in 'RL']
  samples.append(dict(f=f,stretch=stretch,miss=miss,z=floor))
 print('KEYS',diff,'LOOP',loop,'STRETCH',max(x['stretch'] for x in samples),'IK',max(x['miss'] for x in samples))
 print('Z',[(x['f'],round(min(x['z'])*1000,1)) for x in samples])
 (out/'motion-metrics.json').write_text(json.dumps(dict(source=source.name,interpolated=film.name,keyFrames=K,fps=50,checks=[8,16,32],keyMatrixMax=diff,closureMatrixMax=loop,bones=len(P),channels=len(film.fcurves),samples=samples),indent=2))
boots={side:[o for o in scene.objects if o.type=='MESH' and o.name.startswith((side+'.Outsole',side+'.Tread'))] for side in 'LR'}
if __name__=='__main__':
 args=sys.argv[sys.argv.index('--')+1:]
 configure();aim('SE')
 if 'create' in args:
  src=rig.animation_data.action;src.name="A • Walk | eight held keys";src.use_fake_user=True
  a=cyclic(src)
  contacts(a)
  stand=neutral()
  verify(src,a);frame(9)
  rig.name="T-51b • Motion study";rig['help']='Use Action Editor to compare A held, B continuous and C relaxed. Frame 33 closes the cycle. Render 1-32.'
  scene['Source view data']=(out/'views.json').read_text()
  im=bpy.data.images.load(str(out/'T51b_ref.webp'));im.name="Six-view • supplied reference";im.use_fake_user=True;im.pack();im.filepath='//T51b_ref.webp'
  bpy.data.texts.new('Six-view annotations.json').write(scene['Source view data'])
  bpy.data.texts['READ ME · Rig 03'].name='BASE · Rig 03 (archived)'
  bpy.data.texts.new('START HERE').write('T-51b | MOTION STUDY\nThe armature holds three actions. A = Rig 03 held. B = periodic cubic. C = six-view stance study. Select the armature and use Dope Sheet > Action Editor. Frames 1 to 32 at 50 fps, frame 33 repeats frame 1. Original key events every four frames. Step by 4 for the 8-pose take and by 2 for the 16-pose take. The contact frames are 9 and 25. Keep the camera still and turn the armature using Z angles 150, 90, 30, -30, -90, -150 degrees. Look in Image Editor for the packed six-view reference. The scale in scene units is a working convention.\n')
  rig.show_in_front=False
  bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
  for area in bpy.context.screen.areas:
   if area.type=='VIEW_3D':
    area.spaces.active.region_3d.view_perspective='CAMERA'
    area.spaces.active.overlay.show_overlays=False
  bpy.context.preferences.filepaths.save_version=0
  bpy.ops.wm.save_as_mainfile(filepath=str(out/'T51b_Motion.blend'),compress=True)
 if 'walk' in args:
  active(next(a for a in bpy.data.actions if a.name.startswith('B •')))
  for d in ['SE','E','NW','SW','W','NE']:
   aim(d)
   for k in range(32):
    name=d+'-'+('%02d'%k)
    if not (out/'plates'/(name+'.png')).exists():frame(1+k);render(name)
 if 'stance' in args:
  active(next(a for a in bpy.data.actions if a.name.startswith('C •')))
  for d in yaw:
   aim(d);frame(1);render(d+'-stand')
