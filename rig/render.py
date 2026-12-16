"""Create the articulated courier and render a six-direction sprite set in Blender 4.3."""
import bpy, math, sys, os
from mathutils import Vector
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import legs,arms,helmet,torso,pose

out=Path(os.environ.get('OUTPUT','build')).resolve()
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.environ.get('SAMPLES','18'))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=1
scene.cycles.sample_clamp_indirect=2
scene.render.use_persistent_data=True
scene.render.film_transparent=True
scene.render.resolution_x=448
scene.render.resolution_y=336
scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.file_format='PNG'
scene.render.fps=12
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Sky fill')
scene.world.color=(.159,.172,.201)
def surface(name, color, metallic, rough):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF')
    mat.diffuse_color=(*color,1)
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metallic
    p.inputs['Roughness'].default_value=rough
    if name in ('olive','steel','dark'):
        nodes=mat.node_tree.nodes
        n=nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=53
        n.inputs['Detail'].default_value=3
        b=nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value=.19
        b.inputs['Distance'].default_value=.0025
        mat.node_tree.links.new(n.outputs['Fac'],b.inputs['Height'])
        mat.node_tree.links.new(b.outputs['Normal'],p.inputs['Normal'])
    return mat
mats={name:surface(name,*args) for name,args in {
    'olive':((.129,.141,.097),.78,.34),'steel':((.278,.278,.255),.89,.28),
    'edge':((.46,.45,.424),.88,.245),'dark':((.068,.071,.065),.81,.35),
    'black':((.009,.01,.009),.24,.42),'rubber':((.03,.03,.021),.15,.57),
    'brass':((.29,.188,.08),.77,.31),'red':((.25,.026,.01),.47,.38),
    'leather':((.080,.023,.012),.24,.54),'glass':((.005,.009,.008),.49,.155)
}.items()}
def light(name,xyz,energy,size,rgb):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=energy
    data.shape='DISK'
    data.size=size
    data.color=rgb
    ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob)
    ob.location=xyz
    ob.rotation_euler=(Vector((0,0,1.1))-ob.location).to_track_quat('-Z','Y').to_euler()
light('Noon',(3,2,5.5),464,1.75,(1,.95,.84))
light('Sky',(-3,2,3.2),86,3.1,(.75,.85,1))
light('Desert',(-1.3,-2,3.5),225,2.0,(1,.91,.75))
light('Strip',(3,-1,1.4),66,1.5,(.81,.88,1))
bpy.ops.object.camera_add(location=(0,9,4.62))
cam=scene.camera=bpy.context.object
cam.rotation_euler=(Vector((0,0,1.165))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=4.648
parts={}
def joint(label,parent=None):
    ob=bpy.data.objects.new(label,None);scene.collection.objects.link(ob)
    parts[label]=ob
    ob.empty_display_size=.066
    ob.empty_display_type='ARROWS'
    if parent:ob.parent=parts[parent]
    return ob
root=joint('root')
hip=joint('pelvis','root')
chest=joint('chest','pelvis')
torso.build(chest,hip,mats)
helmet.build(joint('helmet','chest'),mats)
for s,d in ((1,'R'),(-1,'L')):
    legs.build(joint('thigh'+d,'pelvis'),joint('shin'+d,'thigh'+d),joint('boot'+d,'shin'+d),s,mats)
    arms.build(joint('arm'+d,'chest'),joint('fore'+d,'arm'+d),joint('fist'+d,'fore'+d),joint('shell'+d,'chest'),s,mats)
# Fit the bulk of the castings to the supplied full-height sprite.
# Expand the actual surface in joint space, keeping joint locations fixed.
for ob in scene.objects:
    if ob.type!='MESH' or not ob.parent:continue
    joint=ob.parent.name
    if joint=='helmet':scale=(1.32,1.32,1.32)
    elif joint.startswith('shell'):scale=(1.08,1.29,1.09)
    elif joint.startswith('arm'):scale=(1.3,1.29,1.023)
    elif joint.startswith('fore'):scale=(1.23,1.23,1.062)
    elif joint.startswith('fist'):scale=(1.12,1.1,1)
    elif joint.startswith('thigh'):scale=(1.35,1.3,1.38)
    elif joint.startswith('shin'):scale=(1.24,1.25,1.26)
    elif joint.startswith('boot'):scale=(1.19,1.13,1)
    elif joint=='chest':scale=(1.08,1.31,.953)
    elif joint=='pelvis':scale=(1.05,1.13,1)
    else:continue
    for vertex in ob.data.vertices:
        vertex.co=Vector([v*m for v,m in zip(vertex.co,scale)])
    ob.data.update()
clips={'idle':1,'walk':8,'punch':10,'roundhouse':16,'guard':1,'reel':1,'down':1}
headings=[150,90,30,-30,-90,-150]
frame=0
for row,angle in enumerate(headings):
    for clip,count in clips.items():
        scene.timeline_markers.new(str(angle)+' '+clip,frame=frame+1)
        for i in range(count):
            frame+=1
            pose.pose(parts,clip,i,angle)
            for ob in parts.values():
                for key in ['location','rotation_quaternion']:
                    ob.keyframe_insert(data_path=key,frame=frame)
scene.frame_end=frame
scene.frame_set(77)
scene.render.filepath='//build/'
if os.environ.get('MODEL','1')=='1':
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Courier.blend'),compress=True)
scene.render.filepath=str(out)+'/'
preview=os.environ.get('PREVIEW','')
if preview:
    for f in map(int,preview.split(',')):
        scene.frame_set(f)
        scene.render.filepath=str(out/('%04d.png'%f))
        bpy.ops.render.render(write_still=True)
else:
    scene.frame_start=int(os.environ.get('FIRST','1'))
    scene.frame_end=int(os.environ.get('LAST',str(frame)))
    bpy.ops.render.render(animation=True)
