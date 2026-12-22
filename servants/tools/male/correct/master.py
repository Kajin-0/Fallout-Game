"""Run in Blender on Actions20_Combat.blend. Save only to the private destination."""
import os,sys,bpy,json,numpy as np,hashlib
from mathutils import Matrix
from pathlib import Path
O=Path(os.environ['O']);F=Path(os.environ['F'])
scene=bpy.context.scene
names=np.load(O/'Combat.npz')['names'].tolist()
rig=next(o for o in scene.objects if o.type=='ARMATURE')
obj=bpy.data.objects['Combat']
def audit():
    m=obj.data;m.calc_loop_triangles()
    def get(x,k,n,d='f'):
        t=np.empty(len(x)*n,d);x.foreach_get(k,t);return t.reshape(-1,n)
    def digest(x):return hashlib.sha256(np.ascontiguousarray(x).tobytes()).hexdigest()
    ref=json.loads((O/'Combat-source.json').read_text())['posed']
    v=get(m.vertices,'co',3)
    assert digest(v)==ref['vertexOrder'] and len(v)==911122
    assert digest(get(m.loop_triangles,'vertices',3,'i'))==ref['indices']
    assert digest(get(m.uv_layers.active.data,'uv',2)[get(m.loop_triangles,'loops',3,'i')])==ref['uv']
    assert digest(get(m.polygons,'material_index',1,'i'))==ref['assignment']
    assert [x.name for x in m.materials]==ref['materials']
    for name,size,color,sha in ref['maps']:
        im=bpy.data.images.get(name)
        if im and im.packed_file:assert hashlib.sha256(im.packed_file.data).hexdigest()==sha
    return v
v=audit()
sys.path.insert(0,str(Path(__file__).parent))
from shell_weights import weights
w=np.zeros((len(v),20),'f')
lookup={g.index:names.index(g.name) for g in obj.vertex_groups if g.name in names}
for a in obj.data.vertices:
    for g in a.groups:
        if g.group in lookup:w[a.index,lookup[g.group]]=g.weight
new=weights(v,w.copy())
for j,name in enumerate(names):
    idx=np.flatnonzero(abs(new[:,j]-w[:,j])>1.e-6)
    if not len(idx):continue
    vals=np.round(new[idx,j]*4096).astype(int)
    order=vals.argsort()
    for block in np.split(order,np.where(np.diff(vals[order]))[0]+1):
        obj.vertex_groups[name].add(idx[block].tolist(),vals[block[0]]/4096,'REPLACE')
print('Plate weights',int((abs(new-w)>1.e-6).any(1).sum()))
bpy.context.view_layer.objects.active=rig;rig.hide_set(False);rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
weapons=['pistol','smg10','huntingRifle','spear']
for name in weapons:
    bone=rig.data.edit_bones.new('socket.'+name)
    bone.head=(0,0,0);bone.tail=(0,.1,0);bone.use_deform=False
bpy.ops.object.mode_set(mode='OBJECT')
for name in weapons:
    mesh=bpy.data.meshes.new(name)
    src=np.load(O/(name+'-mesh.npz'));verts,faces,c=[src[k] for k in src.files]
    mesh.from_pydata(verts.tolist(),[],faces.tolist())
    mats,indices=np.unique(c,axis=0,return_inverse=True)
    for col in mats:
        mat=bpy.data.materials.new('Finish');mat.diffuse_color=(*((col[:3]/255.)**2.2),1.)
        mat.roughness=.84-float(col[3])*.005
        mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',indices.astype('i').ravel())
    item=bpy.data.objects.new(name,mesh);scene.collection.objects.link(item)
    item.parent=rig;item.parent_type='BONE';item.parent_bone='socket.'+name;item.location.y=-.1
    item['source_sha256']=hashlib.sha256(b''.join(src[k].tobytes() for k in src.files)).hexdigest()
takes=np.load(F/'controls.npz')
rig.animation_data.action.use_fake_user=True
def key(p,m,i,last):
    rot=m.to_quaternion()
    if p.name in last:rot.make_compatible(last[p.name])
    last[p.name]=rot.copy();p.rotation_mode='QUATERNION'
    p.rotation_quaternion=rot;p.location=m.translation
    p.keyframe_insert('location',frame=i,group=p.name)
    p.keyframe_insert('rotation_quaternion',frame=i,group=p.name)
for take in takes.files:
    action=bpy.data.actions.new('Fit | '+take);action.use_fake_user=True;rig.animation_data.action=action
    last={}
    for i,frame in enumerate(takes[take],1):
        for j,name in enumerate(names):
            p=rig.pose.bones[name];bone=p.bone
            args={}
            if p.parent:args=dict(parent_matrix=Matrix(frame[names.index(p.parent.name)]),parent_matrix_local=bone.parent.matrix_local)
            key(p,bone.convert_local_to_pose(Matrix(frame[j]),bone.matrix_local,invert=True,**args),i,last)
        for w in weapons:
            key(rig.pose.bones['socket.'+w],Matrix(frame[20]) if take.startswith(w+'/') else Matrix.Translation((0,0,-10)),i,last)
    for fc in action.fcurves:
        for pt in fc.keyframe_points:pt.interpolation='LINEAR'
rig.animation_data.action=bpy.data.actions['Fit | pistol/High']
scene.frame_start=1;scene.frame_end=9;scene.frame_set(4);bpy.context.view_layer.update()
err=max(abs(np.array(rig.pose.bones[n].matrix)-takes['pistol/High'][3,j]).max() for j,n in enumerate(names))
print('Action samples',sum(len(takes[k]) for k in takes.files),'pose error',err,flush=True)
assert err<.0001
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(F/'Combat.blend'),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(F/'Combat.blend'),load_ui=False,use_scripts=False)
obj=bpy.data.objects['Combat'];audit()
print('Reopened, verified source topology, vertex order, UVs, materials and packed maps',flush=True)
