"""Evaluate an unsaved display copy, leaving the packed source untouched."""
from pathlib import Path
import bpy, os, sys, json, numpy as np
out=Path(os.environ['O'])
key=sys.argv[-1]
obj=max((o for o in bpy.context.scene.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
source=obj.data
assert len(source.materials)==1 and source.uv_layers.active
images=[n.image for n in source.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image]
albedo=next(i for i in images if i.colorspace_settings.name=='sRGB')
assert albedo.packed_file
(out/(key+'.image')).write_bytes(albedo.packed_file.data)
proxy=obj.copy()
bpy.context.collection.objects.link(proxy)
mod=proxy.modifiers.new('Offline render copy','DECIMATE')
mod.ratio=min(1,116000/len(source.polygons))
bpy.context.view_layer.update()
model=proxy.evaluated_get(bpy.context.evaluated_depsgraph_get())
mesh=model.data
mesh.calc_loop_triangles()
def get(group,field,n,dtype='f'):
    a=np.empty(len(group)*n,dtype)
    group.foreach_get(field,a)
    return a.reshape(-1,n)
mat=np.array(model.matrix_world)
v=get(mesh.vertices,'co',3)@mat[:3,:3].T+mat[:3,3]
f=get(mesh.loop_triangles,'vertices',3,'i')
uv=get(mesh.uv_layers.active.data,'uv',2)[get(mesh.loop_triangles,'loops',3,'i')]
np.savez(out/(key+'.npz'),v=v,faces=f,uv=uv)
data=dict(key=key,vertices=len(source.vertices),polygons=len(source.polygons),
          groups=len(obj.vertex_groups),images=[list(x.size) for x in images],
          triangles=len(f),bounds=[v.min(0).tolist(),v.max(0).tolist()])
(out/(key+'.json')).write_text(json.dumps(data))
print('EXTRACT',data,flush=True)
