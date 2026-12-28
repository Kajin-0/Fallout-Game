"""Extract only the relevant CC0 anatomy into temporary vertex and face arrays."""
import sys,os,bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'rig06'))
from build import *
T=Path(os.environ['TMPDIR'])
base=T/'base';base.mkdir(exist_ok=True)
assert sha(bpy.data.filepath)=='d17bc078b640abef36214ba56c217803f54929a5aeebfc5cc19ecb07ebbc32c4'
export_mesh(base,'human',HUMAN)
save(base/'human.json',read(ROOT/'data/human-fit.json')['pose'])
show('human');act('01');view(0);configure('human')
for n in ['01','10']:
 act(n)
 np.save(base/(n+'.npy'),np.array([(set_frame(i+1),geom())[1] for i in (range(0,32,4) if n=='10' else [0])]))
for o in sc.objects:
 if o.type=='MESH' and o.users_collection[0].name.split()[0] in HUMAN:
    print('OLD',o.name,o.get('role'),len(o.data.vertices),[m.name for m in o.data.materials],list(o.data.uv_layers.keys()))
for o in bpy.data.objects:
 if o.type=='LIGHT':print('LIGHT',o.name,list(o.location),o.data.energy,o.data.size)
print(sc.view_settings.look,sc.view_settings.exposure)
for m in bpy.data.materials:
 if not m.use_nodes:continue
 p=m.node_tree.nodes.get('Principled BSDF')
 if p:print('MAT',m.name,list(p.inputs['Base Color'].default_value),p.inputs['Roughness'].default_value)
file=T.parent/'input/human_base_meshes_bundle.blend'
assert sha(file)=='3c121505651140ceb4d69fd1d8923f7788ffadd81672f5be14845a5f2c75c137'
with bpy.data.libraries.load(str(file),link=False) as (a,b):
 b.objects=[n for n in a.objects if n.startswith("GEO-head_animation_realistic") or n=="GEO-body_male_realistic"]
record={}
for o in b.objects:
 sc.collection.objects.link(o)
 o.hide_viewport=False;o.hide_set(False)
 name='body' if 'body_' in o.name else o.name.replace('GEO-head_animation_realistic','head')
 log=[]
 for mod in o.modifiers:
    assert mod.type=='MULTIRES'
    log.append([mod.type,mod.levels,mod.render_levels,mod.total_levels])
    mod.levels=1
    mod.show_viewport=True
 bpy.context.view_layer.update()
 g=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
 g.calc_loop_triangles()
 v=np.array([p.co[:] for p in g.vertices])
 f=np.array([p.vertices[:] for p in g.loop_triangles],'i')
 print('INPUT',name,log,len(v),v.min(0),v.max(0),o.matrix_world)
 np.savez(base/(name+'.npz'),v=v,f=f,world=np.array(o.matrix_world),quads=np.asarray([list(p.vertices)+[-1]*(4-len(p.vertices)) for p in g.polygons],dtype='i'))
 record[name]=dict(name=o.name,modifiers=log,vertices=len(v),triangles=len(f))
save(base/'source.json',record)
