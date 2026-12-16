"""Fixed portrait projection into a 3D, camera-specific set of cuirass castings.

Run from the game root with Blender 4.3:
    OUTPUT=/tmp/walk blender -b rig/Courier.blend -P rig/projection.py

Each panel is measured once on the supplied SE view in the rest pose. Cross
sections describe watertight rounded volumes, not planes. The inverse binds are
baked into object-space coordinates. Only the Courier joint tracks move during
a render. No frame-to-frame reprojection or sprite resizing is involved.
"""
from math import pi, cos, sin, copysign
from mathutils import Vector
from pathlib import Path
import sys, os, bpy
from bpy_extras.object_utils import world_to_camera_view

rig=Path(__file__).resolve().parent
sys.path.insert(0,str(rig/'walk3d'))
from castings import panels
scene=bpy.context.scene
out=Path(os.getenv('OUTPUT','walk7')).resolve()
out.mkdir(exist_ok=True,parents=True)
frames=list(map(int,os.getenv('FRAMES','78,79,80,81,82,83,84,85,112').split(',')))
west=frames[0]>=115
if not all((115 if west else 77)<=f<=(152 if west else 114) for f in frames):
    raise ValueError("Render one SE (77–114) or SW (115–152) camera per invocation")
scene.frame_set(77)
pose={obj.name:obj.matrix_world.copy() for obj in scene.objects if obj.type=='EMPTY'}
original_fists=[]
for obj in scene.objects:
    if obj.type=='MESH':
        if obj.parent and obj.parent.name.startswith('boot') and any(k in obj.name for k in ('Outsole','Tread','Boot liner','Heel plate')):
            for vertex in obj.data.vertices:
                v=vertex.co
                v.y*=1.055 if v.y<0 else .76
                v.x*=.89
            obj.data.update()
            continue
        if obj.parent and obj.parent.name.startswith('fist'):original_fists.append(obj)
        obj.hide_render=True
        obj.hide_viewport=True

# Camera pixel basis in metres. The portrait uses the original 2048 square,
# with a 1583 texel vertical crop registered to the 226 pixel standing pose.
camera=scene.camera
R=camera.matrix_world.to_3x3()
u=camera.data.ortho_scale / 448 * 226/1583
ground=world_to_camera_view(scene,camera,Vector((0,0,0)))
origin=Vector((549+(448*ground.x-162)*1583/226,301+(336*(1-ground.y)-62)*1583/226,-39))
def scene_point(x,y,d):
    xx,yy,dd=(Vector((x,y,d))-origin)*u
    return R @ Vector((xx,-yy,dd))

def joint(name):
    if west and name[-1] in 'LR':
        return name[:-1]+('R' if name.endswith('L') else 'L')
    return name

# The elbow and knee get a local frame from the observed proximal/distal pins.
# Registering a point by axial distance separately from its radius preserves
# the actual cross-section in motion and plugs both ends into the rig.
def bind(name,segment):
    parent=scene.objects[joint(name)]
    src=pose[name]
    if segment:
        first,last,tip=segment
        start=scene_point(*first)
        end=scene_point(*last) if last else None
        if tip:
            aim=pose[tip].translation-src.translation
            direction=end-start
            ax=direction.normalized()
            swing=direction.rotation_difference(aim)
            length=(aim.length/direction.length)-1
            def vertex(v):
                point=v-start
                return src.to_quaternion().inverted() @ (swing @ (point+ax*(length*ax.dot(point))))
        else:
            def vertex(v):
                return src.to_quaternion().inverted() @ (v-start)
    else:
        def vertex(v):
            return src.inverted() @ v

    # A sagittal reflection in local joint space, paired with the opposite
    # articulated limb. The ribbed cap has its own alternate texture chart.
    def convert(v):
        q=vertex(v)
        if name.startswith('shell'):
            # Seat each cap 12 mm inboard along its own shoulder rail. The
            # upper-arm pivots and lower edge of the sleeve stay independent.
            q.x += -.012 if name.endswith('R') else .012
        if west: q.x=-q.x
        return q
    return parent,convert


def finish():
    tex=bpy.data.images.load(str(rig.parent/'dist'/'art'/'T-51b.webp'),check_existing=True)
    mat=bpy.data.materials.new('Rest-projected patina')
    mat.use_nodes=True
    tree=mat.node_tree
    tree.nodes.clear()
    def node(t):
        return tree.nodes.new('ShaderNode'+t)
    output=node('OutputMaterial')
    source=node('TexImage'); source.image=tex; source.interpolation='Linear'
    tone=node('Attribute'); tone.attribute_name='Patina'
    shade=node('MixRGB');shade.blend_type='MULTIPLY';shade.inputs[0].default_value=1
    tree.links.new(source.outputs['Color'],shade.inputs[1])
    tree.links.new(tone.outputs['Color'],shade.inputs[2])
    emission=node('Emission')
    tree.links.new(shade.outputs['Color'],emission.inputs['Color'])
    base=node('BsdfPrincipled')
    tree.links.new(shade.outputs['Color'],base.inputs['Base Color'])
    base.inputs['Roughness'].default_value=.43
    base.inputs['Metallic'].default_value=.71
    blend=node('MixShader');blend.inputs[0].default_value=.057
    tree.links.new(emission.outputs[0],blend.inputs[1])
    tree.links.new(base.outputs[0],blend.inputs[2])
    tree.links.new(blend.outputs[0],output.inputs['Surface'])
    return mat
armor=finish()

def signed(num,p):
    return copysign(abs(num)**p,num)

# Horizontal ellipses in camera space. A section contains its ordinate,
# left/right silhouette, center depth, and half-depth along the optical axis.
def cast(name,label,rows,segment=None,profile=1,brightness=1.,mapper=None):
    n=64
    parent,convert=bind(name,segment)
    coords=[];uv=[];weight=[];faces=[]
    for j,row in enumerate(rows):
        y,left,right,center,radius=row
        for i in range(n):
            a=2*pi*i/n
            t=(1+signed(cos(a),profile))*.5
            x=left+(right-left)*t
            depth=center+radius*signed(sin(a),profile)
            v=convert(scene_point(x,y,depth))
            if name.startswith('boot'):
                # Constrain the sole in local ankle space. The animated heel
                # strike and toe roll pivot the entire volume from this seat.
                v.y*=.865 if v.y>0 else .87
                v.x*=.92 if name=='bootR' else .84
                v.z=max(-.14+.51*max(v.y-.194,0),v.z)
            coords.append(tuple(v))
            light=brightness*(1-.69*max(0,-sin(a)))
            sx,sy,shade=mapper(x,y,t,west) if mapper else (x,y,1)
            uv.append((sx/2048,1-sy/2048))
            weight.append(light*shade)
            if j:
                b=(j-1)*n+i
                q=(j-1)*n+(i+1)%n
                faces.append((b,q,q+n,b+n))
    faces.append(tuple(range(n-1,-1,-1)))
    faces.append(tuple(range(len(coords)-n,len(coords))))
    if west:faces=[tuple(reversed(f)) for f in faces]
    data=bpy.data.meshes.new(label)
    data.from_pydata(coords,[],faces)
    data.materials.append(armor)
    attr=data.color_attributes.new('Patina','FLOAT_COLOR','POINT')
    for elem,value in zip(attr.data,weight):elem.color=(value,value,value,1)
    layer=data.uv_layers.new(name='T-51b.ortho')
    for loop in data.loops:layer.data[loop.index].uv=uv[loop.vertex_index]
    for poly in data.polygons:poly.use_smooth=len(poly.vertices)==4
    data.update()
    ob=bpy.data.objects.new(label,data)
    scene.collection.objects.link(ob)
    ob.parent=parent

panels(cast)
if any(9 <= (f-1)%38 < 19 for f in frames):
    # Combat waits with both hands up. Ease the ends of the action into
    # that same joint pose while retaining the original strike and timing.
    from transition import blend_guard
    blend_guard(scene, 115 if west else 77)
scene.render.engine='CYCLES'
scene.render.film_transparent=True
scene.render.resolution_x=448
scene.render.resolution_y=336
scene.render.resolution_percentage=int(os.getenv('SIZE','100'))
scene.render.use_persistent_data=True
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.file_format='PNG'
scene.cycles.use_denoising=False
scene.cycles.samples=int(os.getenv('SAMPLES','12'))
scene.cycles.max_bounces=1
scene.cycles.filter_width=1.15
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
scene.view_settings.exposure=0.
if os.getenv('CHECK') in ('1','only'):
    from check_walk import check
    check(scene,116 if west else 78)
    if any(9 <= (f-1)%38 < 19 for f in frames):
        from check_impact import check as check_impact
        check_impact(scene, west, original_fists)
for f in frames:
    if os.getenv('CHECK')=='only':
        break
    scene.frame_set(f)
    # Guard and punch use the sculpted knuckles of the original rig.
    action=(f-1)%38
    closed=9 <= action < 19 or action==35
    for obj in original_fists:
        obj.hide_render=obj.hide_viewport=not closed
    for name in ('Near gauntlet','Far gauntlet'):
        scene.objects[name].hide_render=closed
    scene.render.filepath=str(out/('%04d.png'%f))
    bpy.ops.render.render(write_still=True)
