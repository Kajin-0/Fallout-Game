"""Portrait experiments. Run with Blender in background on the unmodified R16 cast."""
import os,sys,bpy,math
import numpy as np
from pathlib import Path
from mathutils import Vector
o=Path(os.environ['O'])
s=bpy.context.scene
args=sys.argv[sys.argv.index('--')+1:]
tag,ids,tests=args[:3]
samples=int(args[3]) if len(args)>3 else 12
lightset=os.environ.get('PORTRAIT','studio')
rig=bpy.data.objects['Gate · Vault']
rig.animation_data.action=bpy.data.actions['classic/shift']
rig.update_tag()
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.cycles.samples=samples;s.cycles.use_denoising=True
s.cycles.max_bounces=4;s.cycles.transparent_max_bounces=6
c=s.camera
c.data.type='ORTHO'
def camera(change):
    c.data.ortho_scale=.724 if change else .634
    target=Vector((.008,.036,1.57) if change else (0,.038,1.535))
    c.location=target+Vector((2.01,3.56,.838) if change else (1.83,3.56,.69))
    if change and lightset=='window':
        c.data.ortho_scale=.656
        target=Vector((.003,.040,1.581))
        c.location=target+Vector((2.26,3.56,.871))
    if change and lightset=='rim':
        c.data.ortho_scale=.667
        target=Vector((.006,.04,1.579))
        c.location=target+Vector((2.15,3.56,.888))
    c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
lights=[bpy.data.objects['Area '+str(i)]for i in range(3)]
lights0=[(l.data.energy,l.data.size,l.data.color[:],l.matrix_world.copy())for l in lights]
def light(change):
    if change:
        # Height and spread are deliberately decoupled from view controls.
        setup=[((2.84,2.33,4.14),2.0,253,(1,.972,.966)),
               ((-2.86,2.94,2.68),3.35,145,(.862,.922,1)),
               ((-.78,-2.88,3.06),2.4,153,(1,.944,.900))]
        if lightset=='window':
            setup=[((2.66,1.07,4.32),1.72,284,(1,.938,.858)),
                   ((-1.86,2.94,2.68),3.05,125,(.804,.907,1)),
                   ((-1.97,-2.64,3.41),2.14,221,(1,.929,.859))]
        if lightset=='rim':
            setup=[((2.82,1.72,4.31),1.69,260,(1,.943,.890)),
                   ((-2.85,3.1,2.67),3.5,148,(.854,.917,1)),
                   ((-1.50,-2.7,3.15),1.88,191,(.944,.962,1.))]
        for ob,(p,size,power,rgb)in zip(lights,setup):
            ob.location=p
            ob.rotation_euler=(Vector((0,0,1.55))-ob.location).to_track_quat('-Z','Y').to_euler()
            ob.data.energy=power;ob.data.size=size;ob.data.color=rgb
        s.view_settings.look='AgX - Medium High Contrast'
        s.view_settings.exposure=.18
    else:
        for ob,(power,size,rgb,m)in zip(lights,lights0):
            ob.matrix_world=m;ob.data.energy=power;ob.data.size=size;ob.data.color=rgb
        s.view_settings.look='None';s.view_settings.exposure=0
def evaluated_face():
    # The output of the local display modifier is a snapshot. The R16 cage,
    # animation, weighted masks, actions and UVs stay on the editable actor.
    src=bpy.data.objects['Vault']
    data=np.load(o/'vault-detail.npz')
    v=data['v'];f=data['f'];uv=data['uv']
    dep=bpy.context.evaluated_depsgraph_get()
    obj=src.evaluated_get(dep)
    n=len(src.data.vertices)
    assert len(obj.data.vertices)==n
    pos=np.empty((n,3),'f')
    obj.data.vertices.foreach_get('co',pos.ravel())
    T=np.asarray(rig.pose.bones['head'].matrix@rig.data.bones['head'].matrix_local.inverted())
    rest=np.empty((n,3),'f')
    src.data.shape_keys.key_blocks['R9 sculpt'].data.foreach_get('co',rest.ravel())
    neutral=rest+np.load(o/'vault-shape.npy')
    v[:n]=pos+(((v[:n]-neutral)*(neutral[:,2:3]>1.56))@T[:3,:3].T)
    v[n:]=v[n:]@T[:3,:3].T+T[:3,3]
    mesh=bpy.data.meshes.new('Evaluated · Original')
    mesh.vertices.add(len(v));mesh.vertices.foreach_set('co',np.ascontiguousarray(v,'f').ravel())
    mesh.loops.add(f.size);mesh.loops.foreach_set('vertex_index',np.ascontiguousarray(f,'i').ravel())
    mesh.polygons.add(len(f));mesh.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype='i'))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    mesh.update(calc_edges=True)
    mesh.uv_layers.new(name='UVMap').data.foreach_set('uv',uv.ravel())
    mesh.materials.append(src.data.materials[0])
    show=bpy.data.objects.new('Detail · Portrait',mesh)
    s.collection.objects.link(show)
    src.hide_render=True
    return show
def render(j,test):
    scale=int(args[4]) if len(args)>4 else 1
    s.render.resolution_x=480*scale;s.render.resolution_y=528*scale;s.render.resolution_percentage=100
    s.cycles.use_denoising=False if test=='f' else True
    camera(test in 'cbf')
    light(test in 'lbf')
    s['Identity']=int(j);s.update_tag();s.frame_set(1);bpy.context.view_layer.update()
    show=evaluated_face() if int(j)==0 and test=='f' else None
    print('take',tag,j,test,'samples',samples,'scale',scale,'eye',list(c.location),flush=True)
    s.render.filepath=str(o/f'{tag}-{j}-{test}.png')
    bpy.ops.render.render(write_still=True)
    if show:
        bpy.data.objects['Vault'].hide_render=False
        bpy.data.objects.remove(show,do_unlink=True)
def pack(f):
    image=bpy.data.images.load(str(o/f))
    image.pack()
    image.filepath='//maps/'+f
    return image

def fiber(ob,file):
    a=np.load(o/file)
    v=a['v'];f=a['f'];col=a['c']
    mesh=bpy.data.meshes.new('R22 · '+ob.name)
    mesh.vertices.add(len(v));mesh.vertices.foreach_set('co',np.ascontiguousarray(v,'f').ravel())
    mesh.loops.add(f.size);mesh.loops.foreach_set('vertex_index',np.ascontiguousarray(f,'i').ravel())
    mesh.polygons.add(len(f));mesh.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype='i'))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    mesh.update(calc_edges=True)
    attr=mesh.attributes.new('Pigment','FLOAT_VECTOR','FACE')
    attr.data.foreach_set('vector',np.ascontiguousarray(np.clip(col/255,0,1)**2.2,'f').ravel())
    mat=ob.data.materials[0]
    mesh.materials.append(mat)
    b=mat.node_tree.nodes.get('Principled BSDF')
    b.inputs['Specular IOR Level'].default_value=.29
    b.inputs['Roughness'].default_value=.62
    ob.data=mesh
    ob.vertex_groups.clear()
    group=ob.vertex_groups.new(name='head')
    group.add(list(range(len(v))),1,'REPLACE')

def update():
    body=bpy.data.objects['Vault'];data=body.data
    stack=data.shape_keys.key_blocks
    verts=np.empty((len(data.vertices),3),'f')
    stack[0].data.foreach_get('co',verts.ravel())
    k=body.shape_key_add(name='R22 · Brow and expression',from_mix=False)
    k.data.foreach_set('co',(verts+np.load(o/'vault-shape.npy')).astype('f').ravel());k.value=1
    nodes=data.materials[0].node_tree.nodes
    tex=next(n for n in nodes if n.type=='TEX_IMAGE' and n.image.name.startswith('albedo'))
    tex.image=pack('vault-tone.png')
    b=nodes.get('Principled BSDF')
    b.inputs['Specular IOR Level'].default_value=.12
    # Raise the roughness floor on the old fused hair surface only.
    tree=data.materials[0].node_tree
    code=next(n for n in nodes if n.type=='TEX_IMAGE' and n.image.name.startswith('material'))
    code.image=pack('vault-material.png')
    code.image.colorspace_settings.name='Non-Color'
    normal=next(n for n in nodes if n.type=='TEX_IMAGE' and n.image.name.startswith('relief'))
    normal.image=pack('vault-relief.png')
    normal.image.colorspace_settings.name='Non-Color'
    old=b.inputs['Roughness'].links[0].from_socket
    check=nodes.new('ShaderNodeMath');check.operation='COMPARE'
    check.inputs[1].default_value=40/255;check.inputs[2].default_value=.032
    tree.links.new(code.outputs[0],check.inputs[0])
    mix=nodes.new('ShaderNodeMixRGB');mix.inputs[2].default_value=(.75,.75,.75,1)
    tree.links.new(old,mix.inputs[1]);tree.links.new(check.outputs[0],mix.inputs[0]);tree.links.new(mix.outputs[0],b.inputs['Roughness'])
    # Add a combed fibre layer on the original dark hair. Its visibility is
    # restricted to identity 0, exactly like the underlying original scalp.
    if '0' in ids:
        ob=bpy.data.objects['Groom A'].copy()
        ob.name='Original · Locks'
        ob.data=ob.data.copy()
        ob.data.materials[0]=ob.data.materials[0].copy()
        s.collection.objects.link(ob)
        for d in ob.animation_data.drivers:
            if d.data_path in ('hide_render','hide_viewport'):d.driver.expression='n!=0 or not use'
        fiber(ob,'roots.npz')
    for a in ids:
        j=int(a)-1
        if j<0:continue
        x='ABCD'[j]
        face=bpy.data.objects['Face '+x]
        mat=face.data.materials[0]
        mat.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.034
        if lightset in ('window','rim'):
            tree=mat.node_tree
            bsdf=tree.nodes.get('Principled BSDF')
            bsdf.inputs['Specular IOR Level'].default_value=.159 if lightset=='window' else .082
            rough=bsdf.inputs['Roughness']
            old=rough.links[0].from_socket
            blend=tree.nodes.new('ShaderNodeMath')
            blend.operation='MULTIPLY_ADD'
            blend.inputs[1].default_value=.48
            blend.inputs[2].default_value=.291
            tree.links.new(old,blend.inputs[0]);tree.links.new(blend.outputs[0],rough)
        source=face.data.shape_keys.key_blocks['Sculpt '+x]
        source.value=0
        k=face.shape_key_add(name='R22 · '+x,from_mix=False)
        k.data.foreach_set('co',np.load(o/f'face{j}.npy').astype('f').ravel())
        k.value=1
        tex=next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image.name.startswith('skin'))
        tex.image=pack(f'dialogue{j}.png' if lightset=='rim' else f'tone{j}.png')
        if lightset=='rim':
            groom=bpy.data.objects['Groom '+x]
            brow=groom.copy()
            brow.name='Brow · '+x
            brow.data=groom.data.copy()
            brow.data.materials[0]=groom.data.materials[0].copy()
            s.collection.objects.link(brow)
            fiber(brow,f'eyebrow{j}.npz')
        for index,prefix in enumerate(['Groom ','Beard ']):
            fiber(bpy.data.objects[prefix+x],f'root{j}-{index}.npz')
        print('Prepared',x,flush=True)
    rig.update_tag()
    s.update_tag()
    s.frame_set(1)
    bpy.context.view_layer.update()
if __name__=='__main__':
    if 'f' in tests:
        update()
        fill=bpy.data.lights.new('Lower fill','AREA')
        fill.energy=21 if lightset=='window' else 31;fill.size=2.15;fill.color=(.933,.969,1.)
        ob=bpy.data.objects.new('Lower fill',fill)
        s.collection.objects.link(ob)
        ob.location=(.14,2.59,1.68)
        ob.rotation_euler=(Vector((0,0,1.59))-ob.location).to_track_quat('-Z','Y').to_euler()
    for j in ids:
        for t in tests:render(j,t)
