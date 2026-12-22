"""Blender batch job. Save a full-resolution rigged copy and export its evaluated keys."""
import bpy
import os
import sys
import json
import hashlib
from pathlib import Path
from mathutils import Matrix
import numpy as np
sys.path.insert(0,str(Path(__file__).parent))
import locomotion as dog

source = Path(bpy.data.filepath)
work = Path(os.environ['O'])
master = Path(os.environ['F'])/'Dog.blend'
assert source.resolve()!=master.resolve() and not master.exists()
with source.open('rb') as f:
    assert hashlib.file_digest(f,'sha256').hexdigest()=='a89b39061245d9c7c871e781b2fdbe6a9205dbba436656e0918633a6e9f42faa'
scene = bpy.context.scene
obj, = [o for o in scene.objects if o.type=='MESH']
mesh = obj.data
assert not obj.vertex_groups and mesh.uv_layers.active
textures = [n.image for n in mesh.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image]
assert len(textures)==3 and all(i.packed_file for i in textures)
(work/'Body.image').write_bytes(next(i.packed_file.data for i in textures if i.colorspace_settings.name=='sRGB'))


def data(items,field,n,kind='f'):
    v = np.empty((len(items),n),kind)
    items.foreach_get(field,v.ravel())
    return v


def world(ob):
    m = np.asarray(ob.matrix_world,dtype='f')
    return data(ob.data.vertices,'co',3)@m[:3,:3].T+m[:3,3]


obj.matrix_world = Matrix(dog.BASE)@obj.matrix_world
bpy.context.view_layer.update()
rest = world(obj)
assert abs(rest[:,2].min())<.001
obj.matrix_world.translation.z -= float(rest[:,2].min())
bpy.context.view_layer.update()
rest = world(obj)
mesh.calc_loop_triangles()
faces = data(mesh.loop_triangles,'vertices',3,'i')
uv = data(mesh.uv_layers.active.data,'uv',2)[data(mesh.loop_triangles,'loops',3,'i')]
np.savez(work/'Body.npz',v=rest,faces=faces,uv=uv)
del uv
bpy.ops.object.select_all(action='DESELECT')
arm = bpy.data.armatures.new('Canine')
rig = bpy.data.objects.new('Dog',arm)
scene.collection.objects.link(rig)
rig.show_in_front = True
arm.display_type = 'STICK'
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,parent,a,b in dog.bones():
    joint = arm.edit_bones.new(name)
    joint.head,joint.tail = a,b
    if parent:
        joint.parent = arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
obj.parent = rig
mod = obj.modifiers.new('Canine skin','ARMATURE')
mod.object = rig
mod.use_deform_preserve_volume = True
soles = {}
total = np.zeros(len(rest))
for key,w in dog.weights(rest):
    total += w
    assert w.min()>-1e-5 and w.max()<1.00001
    if key in ('foreR2','foreL2','hindR3','hindL3'):
        soles[key[:-1]] = np.flatnonzero((w>.95)&(rest[:,2]<.02))
    group = obj.vertex_groups.new(name=key)
    # Batched API calls, fitted weights to 10 bits.
    weights = np.rint(w*1023).astype('i')
    sel = np.flatnonzero(weights)
    idx = sel[weights[sel].argsort()]
    for ids in np.split(idx,np.flatnonzero(np.diff(weights[idx]))+1):
        if len(ids):
            group.add(ids.tolist(),float(weights[ids[0]])/1023,'REPLACE')
assert np.allclose(total,1,atol=.0001), (total.min(),total.max())
print('Bound',len(rest),len(faces),len(arm.bones),flush=True)
scene.render.fps = 24
scene.frame_start,scene.frame_end = 1,24
report = dict(vertices=len(rest),triangles=len(faces),bones=len(arm.bones),textures=[list(i.size) for i in textures],poses=[])
last = {}
for k,(clip,n) in enumerate(dog.CYCLES.items()):
    start = 1+k*8
    scene.timeline_markers.new(clip.upper(),frame=start)
    for i in range(n):
        frame = start+i
        target = dog.solve(clip,i)
        for p in rig.pose.bones:
            bind = p.bone.matrix_local
            rel = Matrix(target[p.name])
            if p.parent:
                rel = Matrix(target[p.parent.name]).inverted()@rel
            p.matrix_basis = bind.inverted()@rel@bind
            if p.name in last and p.rotation_quaternion.dot(last[p.name])<0:
                p.rotation_quaternion.negate()
            last[p.name] = p.rotation_quaternion.copy()
            for prop in ('location','rotation_quaternion'):
                p.keyframe_insert(data_path=prop,frame=frame,group=p.name)
rig.animation_data.action.name = 'Dog | Idle 1–8 | Walk 9–16 | Run 17–24'
for f in rig.animation_data.action.fcurves:
    for key in f.keyframe_points:
        key.interpolation='LINEAR'
scene.frame_set(9)
bpy.ops.wm.save_as_mainfile(filepath=str(master),compress=True)
for frame in range(1,25):
    scene.frame_set(frame)
    i = (frame-1)%8
    clip = list(dog.CYCLES)[(frame-1)//8]
    target = dog.solve(clip,i)
    for p in rig.pose.bones:
        assert np.allclose(np.array(p.matrix@p.bone.matrix_local.inverted()),target[p.name],atol=1e-4), (i,p.name)
    v = world(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    assert v.shape==rest.shape and np.isfinite(v).all()
    feet = {name:[float(v[ids,1].mean()),float(v[ids,2].min())] for name,ids in soles.items()}
    report['poses'].append(dict(clip=clip,index=i,feet=feet,minZ=float(v[:,2].min()),maxZ=float(v[:,2].max())))
    np.save(work/f'{clip}{i}.npy',v)
    print(clip,i,round(float(v[:,2].min()),4),flush=True)
(work/'rig.json').write_text(json.dumps(report,indent=2))
