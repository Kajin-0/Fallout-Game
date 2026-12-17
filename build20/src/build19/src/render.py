import bpy,sys,os,numpy as np
from math import radians,cos,sin
from mathutils import Vector as V
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
skin,mode=sys.argv[-2:]
def proxy():
 bpy.ops.object.select_all(action='DESELECT')
 for ob in scene.objects:
  if ob.type!='MESH' or ob.hide_render or len(ob.data.vertices)<8000:continue
  ob.select_set(True);bpy.context.view_layer.objects.active=ob
  dec=ob.modifiers.new('Render mesh','DECIMATE');dec.ratio=max(4200/len(ob.data.vertices),.092 if skin=='T51b' else .17)
  bpy.ops.object.modifier_move_to_index(modifier=dec.name,index=0)
  bpy.ops.object.modifier_apply(modifier=dec.name)
  ob.select_set(False)
def setcam(d,W,H,origin,ppm):
 s=scene;s.render.resolution_x=W;s.render.resolution_y=H;s.render.resolution_percentage=100
 az=radians([150,90,30,-30,-90,-150][d]);e=radians(22.5);cam=s.camera;cam.data.ortho_scale=max(W,H)/ppm
 c=V((0,0,(origin-H/2)/(ppm*cos(e))));cam.location=c+8*V((sin(az)*cos(e),cos(az)*cos(e),sin(e)))
 cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler()
def expose(name,d,i,params):
 setcam(d,*params)
 scene.render.filepath=os.path.abspath('tmp/'+skin+'/%s%d_%02d.png'%(name,d,i))
 bpy.ops.render.render(write_still=True)
def init():
 if skin=='T51b':
  nodes=bpy.data.materials['Material_0'].node_tree.nodes
  assert abs(nodes['Gamma'].inputs[1].default_value-.605)<.00001
  assert nodes['Image Texture'].image.packed_file and nodes['Image Texture'].image.colorspace_settings.name=='sRGB'
  print('Original T51b',nodes['Gamma'].inputs[1].default_value,scene.view_settings.view_transform,scene.view_settings.look,flush=True)
  proxy()
 s=scene;s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.max_bounces=2
 s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE'
 s.render.threads_mode='FIXED';s.render.threads=4;s.render.use_persistent_data=True
 s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.compression=10;s.render.film_transparent=True
 os.makedirs('tmp/'+skin,exist_ok=True)
if mode=='armed':exec(open('src/armed.py').read())
else:
 init()
 def play(k,i):
  arm.animation_data.action=next(a for a in bpy.data.actions if a.name.startswith(k+' |'));arm.update_tag();scene.frame_set(i);bpy.context.view_layer.update()
 idle=('shift','01',[1],0)
 sets=[idle,('shift','19',range(1,33,4),1)] if skin=='Peasant' else [idle,('shift','11',range(1,33,2),1),('punch','20',range(4,26,3),0),('kick','31',range(1,47,3),0),('react','33',[1,4,7,10],0),('react','34',[1],4),('react','32',range(1,23,3),5)]
 for stem,key,frames,first in sets:
  for i,f in enumerate(frames,first):
   if mode=='check' and i not in {'shift':[0,3,5,7] if skin=='Peasant' else [0,5],'punch':[3],'kick':[6],'react':[4,7]}[stem]:continue
   play(key,f)
   spec=dict(shift=(320,368,326,170 if i==0 or skin=='Peasant' else 179),punch=(320,260,218.75,106.25),kick=(320,300,236.25,106.25),react=(320,300,196.875 if i==4 else 236.25,106.25))[stem]
   for d in ([1,2] if mode=='check' else range(6)):
    path='tmp/'+skin+'/%s%d_%02d.png'%(stem,d,i)
    if mode=='resume' and os.path.isfile(path):continue
    expose(stem,d,i,spec)
