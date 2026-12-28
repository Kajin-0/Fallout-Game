"""Fixed registration for the source turnaround and for archived walk scores."""
from pathlib import Path
import sys,math,json,os,hashlib
import numpy as np
import bpy
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
ROOT=Path(__file__).resolve().parent
PROJECT=ROOT.parents[1]
def read(p):return json.loads(Path(p).read_text())
def save(p,d):
    p=Path(p);p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(json.dumps(d,indent=1,ensure_ascii=False,allow_nan=False)+'\n')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
config=read(ROOT/'data/stage.json')
yaw=config['yaw'];dirs=list(yaw)
sc=bpy.context.scene
rig,=[o for o in sc.objects if o.type=='ARMATURE']
R=rig.pose.bones
rad=math.radians
def set_frame(f):
    sc.frame_set(math.floor(f),subframe=f%1);bpy.context.view_layer.update()
def act(prefix,f=1):
    a,=[a for a in bpy.data.actions if a.name.startswith(prefix)]
    rig.animation_data.action=a;rig.update_tag();sc.frame_set(0);set_frame(f)
def geom():
    return np.stack([np.array(b.matrix@b.bone.matrix_local.inverted())[:3] for b in R])
def configure(kind='turnaround',factor=1.,custom=None):
    spec=custom or config[kind]
    r=sc.render;r.resolution_percentage=100
    w,h=spec['width'],spec['height']
    r.resolution_x=round(w*factor);r.resolution_y=round(h*factor)
    cam=sc.camera;data=cam.data;data.type='ORTHO';data.sensor_fit='HORIZONTAL'
    data.ortho_scale=w/spec['ppm'];data.shift_x=data.shift_y=0
    pitch=rad(config['elevation'])
    # Camera basis right = -X, up = -sin(elevation)*Y + cos(elevation)*Z.
    forward=Vector((0,math.cos(pitch),math.sin(pitch)))
    aim=Vector(((spec['floor'][0]-w*.5)/spec['ppm'],0,(spec['floor'][1]-h*.5)/(spec['ppm']*math.cos(pitch))))
    cam.location=aim+forward*8
    cam.rotation_euler=(math.pi/2-pitch,0,math.pi)
    bpy.context.view_layer.update()
    r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.image_settings.color_depth='8';r.image_settings.compression=14
    r.threads_mode='FIXED';r.threads=int(os.environ.get('THREADS','4'));r.film_transparent=True;r.use_motion_blur=False;r.use_persistent_data=True
    sc.cycles.seed=7;sc.cycles.use_animated_seed=False
    x,y=project((0,0,0),False)
    assert np.linalg.norm([x-spec['floor'][0]*factor,y-spec['floor'][1]*factor])<.002,(x,y)
def view(d,marks=False):
    rig.rotation_euler.z=rad(yaw[d] if isinstance(d,str) else float(d))
    dx,dy=config['walk']['marks'][d] if marks else [0,0]
    rig.location=(-dx/104,dy/(104*math.sin(rad(22.5))),0)
    bpy.context.view_layer.update()
def project(pt,local=True):
    w=rig.matrix_world@Vector(pt) if local else Vector(pt)
    u=world_to_camera_view(sc,sc.camera,w)
    return [float(u.x*sc.render.resolution_x),float((1-u.y)*sc.render.resolution_y)]
from functools import lru_cache
@lru_cache(None)
def loaded_hash():return sha(bpy.data.filepath)
def render(p,samples,denoise=True):
    p=Path(p).resolve();p.parent.mkdir(parents=True,exist_ok=True)
    sc.render.filepath=str(p);sc.cycles.samples=samples
    sc.cycles.use_denoising=denoise;sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.denoising_prefilter='ACCURATE';sc.view_layers[0].cycles.use_denoising=denoise
    sc.cycles.use_adaptive_sampling=False
    before=geom()
    lampState=[(o.name,list(o.location),o.data.energy,list(o.data.color),o.data.size) for o in sc.objects if o.type=='LIGHT']
    key=dict(scene=loaded_hash(),pose=hashlib.sha256(before.tobytes()).hexdigest(),
        projection=[list(r) for r in sc.camera.matrix_world],scale=sc.camera.data.ortho_scale,world=[list(r) for r in rig.matrix_world],
        resolution=[sc.render.resolution_x,sc.render.resolution_y],layers=[c.name for c in sc.collection.children if not c.hide_render],
        override=getattr(sc.view_layers[0].material_override,'name',None),samples=samples,denoise=denoise,lamps=lampState,renderer=bpy.app.version_string)
    code=hashlib.sha256(json.dumps(key,sort_keys=True).encode()).hexdigest()
    stamp=Path(os.getenv('TMPDIR','/tmp'))/'stamps'/(hashlib.sha256(str(p).encode()).hexdigest()+'.json')
    if p.is_file() and stamp.is_file() and read(stamp)==dict(key=code,sha=sha(p)):
        print('CACHE',p,flush=True)
        return
    bpy.ops.render.render(write_still=True)
    bpy.context.view_layer.update();assert p.is_file() and np.max(abs(before-geom()))<.00002
    save(stamp,dict(key=code,sha=sha(p)))
    print('PLATE',p.name,sha(p)[:12],flush=True)
def bind():
    return {b.name:[list(b.head_local),list(b.tail_local),b.parent.name if b.parent else None] for b in rig.data.bones}
def describe():
    c=sc.camera
    return dict(source=sha(bpy.data.filepath),actions=[(a.name,len(a.fcurves)) for a in bpy.data.actions],
     camera=dict(position=list(c.location),angle=list(c.rotation_euler),scale=c.data.ortho_scale,fit=c.data.sensor_fit,shift=c.data.shift_y),
     lights={o.name:[list(o.location),o.data.energy,o.data.size,list(o.data.color)] for o in sc.objects if o.type=='LIGHT'},
     profiles=[sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure],
     bones=bind(),constraints={b.name:[(c.name,c.type) for c in b.constraints] for b in R},bonesMap={b.name:list(b.matrix_local.to_3x3().to_euler()) for b in rig.data.bones},
     collections={c.name:[len(c.objects),c.hide_render] for c in bpy.data.collections},
     world=sc.world.name,engine=sc.render.engine)
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0]);out.mkdir(exist_ok=True,parents=True)
    save(out/'study.json',describe());act('C')
    save(out/'neutral.json',{b.name:dict(matrix=[list(q) for q in b.matrix],head=list(b.head),basis=list(b.rotation_euler)) for b in R})
    configure('turnaround')
    for d in dirs:
        view(d);render(out/(d+'.png'),28)
