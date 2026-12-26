"""Build a portable, non-scripted Blender motion preview from verified arrays.

The CPU renderer remains authoritative for pose-specific suit corrections and
lighting. Attach the original head to a bone as a rigid object. Only the body
has deformation groups. All accessory parts are static mesh selections.
"""
import hashlib
import json
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector
import numpy as np


SLOTS=(('right','hand.R','contact.R'),('left','hand.L','contact.L'),
       ('weapon','prop','prop'))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_text())


def mesh(label,v,f):
    data=bpy.data.meshes.new(label)
    data.from_pydata(v.tolist(),[],f.tolist())
    obj=bpy.data.objects.new(label,data)
    bpy.context.collection.objects.link(obj)
    return obj


def material(name,source=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    t=m.node_tree
    out=t.nodes.get('Principled BSDF')
    if source:
        image=bpy.data.images.load(str(source))
        image.name=name
        assert min(image.size)>0
        image.pack()
        image.filepath_raw='//'+name+('.png' if image.file_format=='PNG' else '.jpg')
        node=t.nodes.new('ShaderNodeTexImage')
        node.image=image
    else:
        node=t.nodes.new('ShaderNodeVertexColor')
        node.layer_name='Color'
    node.location=(-620,260)
    t.nodes.active=node
    t.links.new(node.outputs['Color'],out.inputs['Base Color'])
    return m


def parent(obj,rig,key):
    obj.parent=rig
    obj.parent_type='BONE'
    obj.parent_bone=key
    obj.matrix_parent_inverse=Matrix.Translation((0,-rig.data.bones[key].length,0))
    obj.lock_scale=(True,True,True)


def shell(rig,data,rest,tex,dq):
    top,body=parts=[mesh(k,data[k],data[k+'_f']) for k in ('top','body')]
    for obj in parts:
        lay=obj.data.uv_layers.new(name='UVMap')
        lay.data.foreach_set('uv',data[obj.name+'_uv'].ravel())
        obj.data.materials.append(tex)
    # Keep original source coordinates. Bone object parenting uses the tail.
    parent(top,rig,'head')
    top.matrix_parent_inverse @= Matrix(data['bind'][3].tolist()).inverted()
    top.hide_select=True
    top.lock_location=top.lock_rotation=(True,True,True)
    top['protection']='Rigid head. No edits or weight groups.'
    weights=data['w']
    for i,name in enumerate(rest['names']):
        b=rig.data.bones[name]
        b.use_deform=True
        group=body.vertex_groups.new(name=name)
        for j in np.flatnonzero(weights[:,i]):
            group.add([int(j)],float(weights[j,i]),'REPLACE')
    mod=body.modifiers.new('Body only','ARMATURE')
    mod.object=rig
    mod.use_deform_preserve_volume=dq
    mod.use_vertex_groups=True
    mod.use_bone_envelopes=False
    if 'sleeve1' in data.files:sleeve(body,rig,data)
    body_pin(body,top,data)


def body_pin(body,top,data):
    # Dual quaternion blending does not commute with the boundary lerp.
    # Evaluate it after the armature, using the attachment's rigid placement.
    me=body.data
    me.attributes.new('Collar rest','FLOAT_VECTOR','POINT').data.foreach_set(
            'vector',data['body'].ravel())
    me.attributes.new('Pin','FLOAT','POINT').data.foreach_set('value',data['pin'])
    tree=bpy.data.node_groups.new('Collar · body only','GeometryNodeTree')
    for direction in ('INPUT','OUTPUT'):
        tree.interface.new_socket(name='Geometry',in_out=direction,socket_type='NodeSocketGeometry')
    def node(kind,x,y):
        n=tree.nodes.new(kind)
        n.location=(x,y)
        return n
    inp=node('NodeGroupInput',-500,210)
    out=node('NodeGroupOutput',810,210)
    att=node('GeometryNodeInputNamedAttribute',-970,-30)
    att.data_type='FLOAT_VECTOR'
    att.inputs['Name'].default_value='Collar rest'
    origin=node('GeometryNodeObjectInfo',-970,-200)
    origin.transform_space='RELATIVE'
    origin.inputs['Object'].default_value=top
    orient=node('ShaderNodeVectorRotate',-726,-100)
    orient.rotation_type='EULER_XYZ'
    add=node('ShaderNodeVectorMath',-510,-100)
    add.operation='ADD'
    raw=node('GeometryNodeInputPosition',-520,-350)
    diff=node('ShaderNodeVectorMath',-310,-100)
    diff.operation='SUBTRACT'
    attr=node('GeometryNodeInputNamedAttribute',-290,-360)
    attr.data_type='FLOAT'
    attr.inputs['Name'].default_value='Pin'
    scale=node('ShaderNodeVectorMath',-60,-100)
    scale.operation='SCALE'
    result=node('GeometryNodeSetPosition',580,210)
    connect=tree.links.new
    connect(inp.outputs[0],result.inputs['Geometry'])
    connect(att.outputs['Attribute'],orient.inputs['Vector'])
    connect(origin.outputs['Rotation'],orient.inputs['Rotation'])
    connect(orient.outputs['Vector'],add.inputs[0])
    connect(origin.outputs['Location'],add.inputs[1])
    connect(add.outputs[0],diff.inputs[0])
    connect(raw.outputs[0],diff.inputs[1])
    connect(diff.outputs[0],scale.inputs[0])
    connect(attr.outputs['Attribute'],scale.inputs['Scale'])
    connect(scale.outputs[0],result.inputs['Offset'])
    connect(result.outputs['Geometry'],out.inputs[0])
    body.modifiers.new('Collar pin','NODES').node_group=tree


def sleeve(body,rig,data):
    body.shape_key_add(name='Basis')
    for key in sorted(k for k in data.files if k.startswith('sleeve')):
        i=int(key[6:])
        field=body.shape_key_add(name='Wipe '+str(i),from_mix=False)
        field.data.foreach_set('co',data[key].ravel())
        d=field.driver_add('value').driver
        d.type='AVERAGE'
        v=d.variables.new()
        v.type='SINGLE_PROP'
        v.targets[0].id=rig
        path='pose.bones["forearm.L"]["'+key+'"]'
        v.targets[0].data_path=path
        rig.pose.bones['forearm.L'][key]=0.
        for action in bpy.data.actions:
            curve=action.fcurves.new(path,index=0,action_group='forearm.L')
            if action.name=='pistol/Idle':
                for j,t in enumerate(step_times(action)):
                    curve.keyframe_points.insert(int(t),float(i==j),options={'FAST'}).interpolation='LINEAR'
            else:
                curve.keyframe_points.insert(1,0)
            curve.update()


def selector(obj,rig,control):
    tree=bpy.data.node_groups.new(obj.name+' · display','GeometryNodeTree')
    for direction in ('INPUT','OUTPUT'):
        tree.interface.new_socket(name='Geometry',in_out=direction,socket_type='NodeSocketGeometry')
    def node(kind,x,y):
        n=tree.nodes.new(kind)
        n.location=(x,y)
        return n
    inp=node('NodeGroupInput',-480,120)
    out=node('NodeGroupOutput',260,120)
    att=node('GeometryNodeInputNamedAttribute',-480,-130)
    att.data_type='INT'
    att.inputs['Name'].default_value='Part'
    test=node('FunctionNodeCompare',-230,-130)
    test.data_type='INT'
    test.operation='NOT_EQUAL'
    remove=node('GeometryNodeDeleteGeometry',0,120)
    remove.domain='FACE'
    remove.mode='ALL'
    tree.links.new(inp.outputs[0],remove.inputs['Geometry'])
    tree.links.new(att.outputs['Attribute'],test.inputs[2])
    tree.links.new(test.outputs['Result'],remove.inputs['Selection'])
    tree.links.new(remove.outputs['Geometry'],out.inputs[0])
    rig.pose.bones[control]['Part']=0
    path='pose.bones["'+control+'"]["Part"]'
    fc=test.inputs[3].driver_add('default_value')
    d=fc.driver
    d.type='AVERAGE'
    v=d.variables.new()
    v.type='SINGLE_PROP'
    v.targets[0].id=rig
    v.targets[0].data_path=path
    obj.modifiers.new('Selected part','NODES').node_group=tree
    return path


def cue(row,key,slot):
    if slot in ('magazine','fresh'):
        return 'magazine' if row.get(slot) is not None else None
    if slot=='weapon':
        if 'magazine' in row:return 'receiver'
        return key.split('/')[0] if row['prop'] is not None else None
    return row['hands'][int(slot=='left')]


def step_times(action):
    return 1+np.round(np.cumsum([0]+json.loads(action['exposure_ms'])[:-1])).astype(int)


def accessory(data,rig,slot,joint,control,mat,labels,meta):
    obj=mesh(slot,data[slot+'_v'],data[slot+'_f'])
    parent(obj,rig,joint)
    me=obj.data
    att=me.attributes.new('Part','INT','FACE')
    att.data.foreach_set('value',data[slot+'_id'].ravel())
    col=me.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
    rgb=data[slot+'_rgb'].astype('f')/255.
    rgb=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    rgba=np.ones((len(rgb),4),'f')
    rgba[:,:3]=rgb
    col.data.foreach_set('color',np.repeat(rgba,3,axis=0).ravel())
    me.materials.append(mat)
    path=selector(obj,rig,control)
    rig.pose.bones[control]['Options']=json.dumps({k:v[0] for k,v in labels.items()})
    for action in bpy.data.actions:
        times=step_times(action)
        curve=action.fcurves.new(path,index=0,action_group=control)
        rows=meta[action.name]['meta']
        assert len(times)==len(rows)
        curve.keyframe_points.add(len(times))
        for p,t,r in zip(curve.keyframe_points,times,rows):
            key=cue(r,action.name,slot)
            p.co=(int(t),0 if key is None else labels[key][0])
            p.interpolation='CONSTANT'
        curve.update()


def create(folder,masters,dest,data,proof,rig,meta):
    assert not bpy.data.meshes and not dest.exists()
    original=masters/proof['texture']
    assert digest(original.read_bytes())==proof['texture_sha']
    tex=material(folder.name+' · surface',original)
    shell(rig,data,read(folder/'rest.json'),tex,proof['dq'])
    mat=material('Hand and equipment')
    for slot,joint,control in SLOTS:
        accessory(data,rig,slot,joint,control,mat,proof['labels'][slot],meta)
    rig['evaluation']='Body preview. Use the guarded evaluator for production output.'
    rig.show_in_front=False
    rig.data.display_type='STICK'
    sc=bpy.context.scene
    sc.sync_mode='FRAME_DROP'
    key='spear/Thrust' if folder.name=='Combat' else 'knife/Thrust'
    action=bpy.data.actions.get(key) or bpy.data.actions.get('free/Walk') or bpy.data.actions[0]
    rig.animation_data.action=action
    sc.frame_end=max(2,round(sum(json.loads(action['exposure_ms']))))
    times=step_times(action)
    sc.frame_set(int(times[len(times)//2]))
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            v=area.spaces.active
            v.region_3d.view_distance=3.45
            v.region_3d.view_location=(0,.1,.97)
            v.region_3d.view_rotation=Vector((.76,-1.,-.38)).to_track_quat('-Z','Y')
            v.region_3d.view_perspective='ORTHO'
            v.shading.type='SOLID'
            v.shading.color_type='TEXTURE'
            v.overlay.show_bones=False
            v.overlay.show_relationship_lines=False
            v.overlay.show_cursor=False
            v.overlay.show_outline_selected=False
    note=bpy.data.texts.get('A01 • Controls') or bpy.data.texts.new('A01 • Controls')
    note.clear()
    note.write('Select the rig and choose an Action in the Action Editor. Enable Bones in Overlays to pose it.\n'
               'Each frame is one millisecond. Action markers identify events. Playback uses frame dropping.\n'
               'Exposure times are in the Action properties. Adjust the playback range when switching Actions.\n'
               'Use material preview for tool and hand colors. Contact and prop bones key each Part selection.\n'
               'Leave the top object and its rigid bone attachment untouched. Only the body has skin weights.\n'
               'Use the guarded CPU evaluator for production renders, suit fields and body correctives.\n')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True,check_existing=False)
    print(folder.name,'saved',len(bpy.data.actions),'preview Actions',flush=True)


def coords(me):
    v=np.empty((len(me.vertices),3),'f')
    me.vertices.foreach_get('co',v.ravel())
    return v


def xform(v,m):
    return v@m[:3,:3].T+m[:3,3]


def reopen(folder,masters,dest,data,proof,rig,meta):
    top,body=[bpy.data.objects[k] for k in ('top','body')]
    assert not top.modifiers and not top.vertex_groups and not top.data.shape_keys
    assert top.parent_type=='BONE' and top.parent==rig and top.parent_bone=='head'
    assert [m.type for m in body.modifiers]==['ARMATURE','NODES']
    for obj in (top,body):
        me=obj.data
        assert np.array_equal(coords(me),data[obj.name])
        uv=np.empty((len(me.loops),2),'f')
        me.uv_layers[0].data.foreach_get('uv',uv.ravel())
        assert np.array_equal(uv,data[obj.name+'_uv'].reshape(-1,2))
        f=np.empty((len(me.loops),),'i')
        me.loops.foreach_get('vertex_index',f)
        assert np.array_equal(f,data[obj.name+'_f'].ravel())
        im=next(n.image for n in me.materials[0].node_tree.nodes if n.type=='TEX_IMAGE')
        assert digest(im.packed_file.data)==proof['texture_sha']
    samples=[]
    parts={}
    for slot,joint,control in SLOTS:
        f=data[slot+'_f']
        points=data[slot+'_v']
        ids=data[slot+'_id']
        parts[slot]={i:points[f[ids==i]].reshape(-1,3) for i in np.unique(ids)}
    original=data['top'].astype('d')
    with np.load(folder/'poses.npz') as poses:
        for field,(key,i) in proof['probes'].items():
            action=bpy.data.actions[key]
            rig.animation_data.action=action
            rig.update_tag()
            bpy.context.scene.frame_set(int(step_times(action)[i]))
            graph=bpy.context.evaluated_depsgraph_get()
            ev=top.evaluated_get(graph)
            assert np.array_equal(coords(ev.data),original)
            mat=np.array(ev.matrix_world)
            world=xform(original,mat)
            ref=data['bind'][3]@np.linalg.inv(poses[key][i,3])
            err=np.linalg.norm(xform(world,ref)-original,axis=1)
            ortho=np.linalg.norm(mat[:3,:3].T@mat[:3,:3]-np.eye(3))
            assert np.linalg.det(mat[:3,:3])>0
            bv=coords(body.evaluated_get(graph).data)
            seam=np.linalg.norm(world[data['seam_top']]-bv[data['seam_body']],axis=1)
            diff=np.linalg.norm(bv-data[field],axis=1)
            slots={}
            part_error=0.
            for slot,joint,control in SLOTS:
                name=cue(meta[key]['meta'][i],key,slot)
                desired=proof['labels'][slot].get(name,[0,0,0])
                acc=bpy.data.objects[slot].evaluated_get(graph)
                actual=len(acc.data.polygons)
                assert actual==desired[2],(key,i,slot,name,desired,actual)
                if actual:
                    ids=np.empty(actual,'i')
                    acc.data.attributes['Part'].data.foreach_get('value',ids)
                    assert np.all(ids==desired[0])
                    indices=np.empty(len(acc.data.loops),'i')
                    acc.data.loops.foreach_get('vertex_index',indices)
                    actual_world=xform(coords(acc.data)[indices],np.array(acc.matrix_world))
                    if slot in ('weapon','magazine','fresh'):
                        prop=np.array(meta[key]['meta'][i]['prop' if slot=='weapon' else slot])
                        placement=np.eye(4)
                        placement[:3,:3]=prop[3:].reshape(3,3)
                        placement[:3,3]=prop[:3]
                    else:
                        placement=poses[key][i,7 if slot=='right' else 11]
                    expected=xform(parts[slot][desired[0]],placement)
                    delta=float(np.linalg.norm(actual_world-expected,axis=1).max())
                    part_error=max(part_error,delta)
                slots[slot]=name
            row=dict(key=key,frame=i,selected=slots,local_max_m=float(err.max()),
                     seam_max_m=float(seam.max()),ortho=float(ortho),accessory_max_m=part_error,
                     preview_body_p95_m=float(np.percentile(diff,95)),
                     preview_body_max_m=float(diff.max()))
            if max(err.max(),seam.max(),ortho)>8e-6 or max(part_error,diff.max())>5e-5:
                raise ValueError(row)
            samples.append(row)
    report=dict(actor=folder.name,samples=samples,protected=int(data['head'].sum()),
        rigid_vertices=len(original),neck_pairs=len(seam),actions=len(bpy.data.actions),
        original_coords_uv_faces_equal=True,packed_texture=proof['texture_sha'])
    dest.write_text(json.dumps(report,indent=2)+'\n')
    print(folder.name,len(samples),'probes',*(f'{k}={max(s[k] for s in samples):.4g}'
          for k in ('local_max_m','seam_max_m','preview_body_p95_m','preview_body_max_m')))


if __name__=='__main__':
    job,root,src,arrays,out=sys.argv[sys.argv.index('--')+1:]
    folder=Path(src)
    proof=read(Path(arrays)/(folder.name+'.json'))
    assert digest((folder/'takes.json').read_bytes())==proof['sets']
    SLOTS=tuple(s for s in SLOTS if s[0] in proof['labels'])
    for part in ('magazine','fresh'):
        if part in proof['labels']:SLOTS+=((part,part,part),)
    rig,=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
    with np.load(Path(arrays)/(folder.name+'.npz'),allow_pickle=False) as arrays:
        dict(create=create,reopen=reopen)[job](folder,Path(root),Path(out),arrays,proof,rig,
                                              read(folder/'takes.json'))
