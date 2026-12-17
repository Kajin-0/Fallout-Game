import bpy,sys,os,numpy as np
from math import radians,cos,sin
from mathutils import Vector as V
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
skin,mode=sys.argv[-2:]
def finish():
 # Modify only the working copy of the packed color texture, in linear light.
 m=bpy.data.materials['Material_0'];nodes=m.node_tree.nodes;im=nodes['Image Texture'].image
 assert im.colorspace_settings.name=='sRGB'
 assert nodes['Map Range'].inputs[0].links[0].from_socket.name=='Blue'
 assert nodes['Map Range.001'].inputs[0].links[0].from_socket.name=='Green'
 pixels=np.empty(len(im.pixels),'f');im.pixels.foreach_get(pixels)
 for block in np.array_split(pixels.reshape(-1,4),64):
  rgb=block[:,:3]
  v=np.power(np.maximum(rgb,0),1/2.2);r,g,b=v.T
  red=np.clip((r-g-.014)*27,0,1)
  shell=np.clip((g-b-.012)*53,0,1)*(1-red)
  y=(r*.28+g*.58+b*.14)[:,None]
  neutral=y*np.array([1.,1.018,1.045])
  green=(v+(v-y)*.9)*np.array([1.025,1.098,.886])
  rust=v*np.array([1.18,.9,.82])
  result=neutral+(green-neutral)*shell[:,None]+(rust-neutral)*red[:,None]
  rgb[:]=np.power(np.clip(result,0,1),2.2)
 im.pixels.foreach_set(pixels);im.update()
 nodes['Gamma'].inputs[1].default_value=.666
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
 if mode=='unarmed':
  proxy();bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('tmp/Proxy18.blend'))
 if skin=='T51b':finish()
 if skin!='T51b' or 'Proxy18' not in bpy.data.filepath:proxy()
 s=scene;s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.max_bounces=2
 s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE'
 s.render.threads_mode='FIXED';s.render.threads=4;s.render.use_persistent_data=True
 s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.compression=10;s.render.film_transparent=True
 os.makedirs('tmp/'+skin,exist_ok=True)
def unarmed():
 init()
 for stem,action,values in [('shift','01 | Standing',[1]),('shift','10 | Walk - eight exposures',[1+4*i for i in range(8)]),('punch','20 | Punch',range(4,26,3)),('kick','31 | Kick',range(1,47,3)),('react','33 | Hit',[1,4,7,10]),('react','34 | Down',[1]),('react','32 | Dodge',range(1,23,3))]:
  arm.animation_data.action=bpy.data.actions[action];arm.update_tag()
  for i,frame in enumerate(values):
   j=i+{'10':1,'34':4,'32':5}.get(action[:2],0)
   if mode=='test' and j!=dict(shift=0,punch=3,kick=6,react=6)[stem]:continue
   scene.frame_set(frame);bpy.context.view_layer.update()
   spec=dict(shift=(280,322,285.25,143.5),punch=(320,260,218.75,102.5),kick=(320,300,236.25,102.5),react=(320,300,196.875 if j==4 else 236.25,102.5))[stem]
   for d in ([1,2] if mode=='test' else range(6)):expose(stem,d,j,spec)
if mode in ('test','unarmed'):unarmed()
else:exec(open('src/armed.py').read())

