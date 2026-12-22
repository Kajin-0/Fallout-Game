"""Full-resolution source export and editable action construction. Run inside Blender."""
from pathlib import Path
import os
import sys
import hashlib
import bpy
import numpy as np
from mathutils import Matrix

O=Path(os.environ['O'])
F=Path(os.environ['F'])
scene=bpy.context.scene
obj,=[o for o in scene.objects if o.type=='MESH']
mesh=obj.data
with open(bpy.data.filepath,'rb') as src:
    assert hashlib.file_digest(src,'sha256').hexdigest()=='834e8ea55f53962c57e82862268e6327479512a6bc086f1a8830d321adc1ec91'
assert not obj.vertex_groups and len(mesh.vertices)==798454
images=[n.image for n in mesh.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image]
assert len(images)==3 and all(i.packed_file for i in images)


def read(items,key,size,kind='f'):
    a=np.empty((len(items),size),kind)
    items.foreach_get(key,a.ravel())
    return a


def points(ob):
    m=np.array(ob.matrix_world,dtype='f')
    return read(ob.data.vertices,'co',3)@m[:3,:3].T+m[:3,3]


def export():
    mesh.calc_loop_triangles()
    uv=read(mesh.uv_layers.active.data,'uv',2)
    tri=read(mesh.loop_triangles,'loops',3,'i')
    np.savez(O/'Source.npz',v=points(obj),faces=read(mesh.loop_triangles,'vertices',3,'i'),uv=uv[tri])
    (O/'Source.image').write_bytes(next(i.packed_file.data for i in images if i.colorspace_settings.name=='sRGB'))


def animate():
    data=np.load(O/'FemaleRig.npz')
    obj.matrix_world=Matrix(data['base'])@obj.matrix_world
    bpy.ops.object.select_all(action='DESELECT')
    arm=bpy.data.armatures.new('Female anatomy')
    rig=bpy.data.objects.new('Vault13Female',arm)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    arm.display_type='STICK'
    rig.show_in_front=True
    bpy.ops.object.mode_set(mode='EDIT')
    for name,parent,head,tail in zip(data['names'],data['parents'],data['heads'],data['tails']):
        b=arm.edit_bones.new(str(name))
        b.head,b.tail=head,tail
        if parent:
            b.parent=arm.edit_bones[str(parent)]
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.parent=rig
    mod=obj.modifiers.new('Deform','ARMATURE')
    mod.object=rig
    mod.use_deform_preserve_volume=True
    for name,w in zip(data['names'],data['weights']):
        g=obj.vertex_groups.new(name=str(name))
        idx=np.flatnonzero(w)
        idx=idx[w[idx].argsort()]
        for ids in np.split(idx,np.flatnonzero(np.diff(w[idx]))+1):
            if len(ids):
                g.add(ids.tolist(),float(w[ids[0]])/1023,'REPLACE')
    scene.render.fps=24
    rig.animation_data_create()
    for clip in ('walk','punch'):
        keys=data[clip]
        action=bpy.data.actions.new('Vault13Female | '+clip.title())
        action.use_fake_user=True
        rig.animation_data.action=action
        previous={}
        for i,matrices in enumerate(list(keys)+([keys[0]] if clip=='walk' else [])):
            target={str(k):Matrix(m) for k,m in zip(data['names'],matrices)}
            for p in rig.pose.bones:
                bind=p.bone.matrix_local
                rel=target[p.name]
                if p.parent:
                    rel=target[p.parent.name].inverted()@rel
                p.matrix_basis=bind.inverted()@rel@bind
                if p.name in previous and previous[p.name].dot(p.rotation_quaternion)<0:
                    p.rotation_quaternion.negate()
                previous[p.name]=p.rotation_quaternion.copy()
                for prop in ('location','rotation_quaternion'):
                    p.keyframe_insert(data_path=prop,frame=i+1,group=p.name)
        for curve in action.fcurves:
            for key in curve.keyframe_points:
                key.interpolation='LINEAR'
            if clip=='walk':
                curve.modifiers.new('CYCLES')
        for i,matrices in enumerate(keys):
            scene.frame_set(i+1)
            for name,m in zip(data['names'],matrices):
                p=rig.pose.bones[str(name)]
                assert np.allclose(p.matrix@p.bone.matrix_local.inverted(),m,atol=.0001),(clip,i,name)
            v=points(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            assert np.isfinite(v).all() and len(v)==len(mesh.vertices)
            np.save(O/f'{clip}{i}.npy',v)
            print(clip,i,v[:,2].min(),flush=True)
    scene.frame_start,scene.frame_end=1,9
    scene.frame_set(4)
    path=F/'Vault13Female.blend'
    assert not path.exists()
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)


if sys.argv[-1]=='export':
    export()
elif sys.argv[-1]=='animate':
    animate()
else:
    raise ValueError('Expected export or animate')
