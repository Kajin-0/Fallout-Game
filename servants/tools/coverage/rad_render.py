"""Render the adult's private verified copy at full resolution with Cycles."""
import sys,math,json,hashlib,time
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'animation'))
from source_mesh import digest,read


def sha(p):
    with open(p,'rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()


def render(controls,out,pick):
    stamp=time.monotonic()
    proof=json.loads((controls/'fall.json').read_bytes())
    receipt=proof['source']
    assert sha(bpy.data.filepath)==receipt['sha256']
    out.mkdir(parents=True,exist_ok=True)
    scene=bpy.context.scene
    assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
    for image,item in receipt['maps'].items():
        tex=bpy.data.images[image]
        assert tex.packed_file and digest(tex.packed_file.data)==item['sha256']
    originals=[];meshes=[]
    for key,it in receipt['parts'].items():
        orig=bpy.data.objects[key]
        originals.append(orig)
        raw=orig.data
        raw.calc_loop_triangles()
        v=read(raw.shape_keys.key_blocks['Rest'].data,'co',3)
        f=read(raw.loop_triangles,'vertices',3,'i')
        uv=read(raw.uv_layers.active.data,'uv',2)[read(raw.loop_triangles,'loops',3,'i')]
        for name,arr in [('v',v),('faces',f),('uv',uv)]:
            assert digest(arr)==it['buffers'][name],name
        if not meshes:
            mask=np.load(controls/'guard.npy')
            assert digest(mask)==proof['guard']
            region=v[mask].astype('d')
            assert digest(region)==proof['rest']
        # No modifiers, rig operators, simplification or texture changes.
        mesh=raw.copy()
        obj=bpy.data.objects.new('Fall | '+str(it['index']),mesh)
        scene.collection.objects.link(obj)
        assert not obj.modifiers and not obj.animation_data
        obj.matrix_world=orig.matrix_world
        assert np.allclose(np.array(obj.matrix_world),np.eye(4),atol=1.e-7)
        if mesh.shape_keys:
            assert mesh.shape_keys!=raw.shape_keys
            obj.shape_key_clear()
        assert not mesh.shape_keys and len(mesh.vertices)==len(v)
        orig.hide_render=True
        meshes.append(mesh)
        print('Rest',it['index'],len(mesh.vertices),len(mesh.polygons),flush=True)
    assert len(meshes)==3
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=2
    scene.cycles.device='CPU'
    render=scene.render
    render.use_persistent_data=True
    render.film_transparent=True
    render.image_settings.file_format='PNG'
    render.image_settings.color_mode='RGBA'
    render.resolution_percentage=100
    render.use_sequencer=False
    render.use_compositing=False
    scene.view_settings.exposure=.14
    # Overscan for restored full-density tips. Same world camera and centre.
    w,h=464,400
    render.resolution_x=w;render.resolution_y=h
    cam=scene.camera
    cam.data.type='ORTHO'
    cam.data.ortho_scale=w/105
    el=math.radians(22.5)
    center=Vector((0,0,96/(105*math.cos(el))))
    for pose in pick:
        i,d=map(int,pose)
        label=f'{i}-{d}'
        report=out/(label+'.json')
        if report.exists():
            previous=json.loads(report.read_text())
            if previous['code']==sha(__file__) and previous['sha256']==sha(out/(label+'.png')):continue
            raise ValueError('Changed render configuration')
        row=proof['states'][str(i)]
        data=controls/(str(i)+'.npz')
        assert sha(data)==row['sha256']
        with np.load(data) as archive:
            for j,mesh in enumerate(meshes):
                v=archive[str(j)]
                mesh.vertices.foreach_set('co',v.ravel())
                mesh.update()
                back=read(mesh.vertices,'co',3)
                assert np.array_equal(v,back)
                if j==0:
                    matrix=np.array(row['matrix'])
                    rigid=(back[mask]-matrix[:3,3]) @ matrix[:3,:3]
                    residual=float(np.linalg.norm(rigid-region,axis=1).max())
                    assert residual<5e-7
        az=math.radians([150,90,30,-30,-90,-150][d])
        cam.location=center+8*Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)))
        cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
        bpy.context.view_layer.update()
        output=out/(label+'.png')
        render.filepath=str(output)
        bpy.ops.render.render(write_still=True)
        info=dict(key=i,heading=d,code=sha(__file__),control=row['sha256'],sha256=sha(output),
                  head_local=residual,protected=proof['region'],size=[w,h],ppm=105,origin=[w//2,h//2+64],
                  plane=[w//2,h//2+96],source=receipt['sha256'])
        report.write_text(json.dumps(info,indent=1)+'\n')
        print('Rendered',label,'seconds',round(time.monotonic()-stamp,2),flush=True)
    for obj in originals:
        assert digest(read(obj.data.shape_keys.key_blocks['Rest'].data,'co',3))==receipt['parts'][obj.name]['buffers']['v']


if __name__=='__main__':
    source,output,*selection=sys.argv[sys.argv.index('--')+1:]
    render(Path(source),Path(output),selection or [f'{i}{j}' for i in range(8) for j in range(6)])
