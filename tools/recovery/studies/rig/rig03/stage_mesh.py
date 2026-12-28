"""Blender 4.3.2. Extract the actual Rig 02 bind mesh for the contour solver."""
import sys,bpy,json,numpy as np
from pathlib import Path
root=Path(sys.argv[sys.argv.index('--')+1]);root.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
rig,=[o for o in scene.objects if o.type=='ARMATURE']
bones=list(rig.data.bones);index={b.name:i for i,b in enumerate(bones)}
assert len(index)==27
rest={b.name:[list(b.head_local),list(b.tail_local),b.parent.name if b.parent else None] for b in bones}
cfg=json.loads(bpy.data.texts['fit.json'].as_string())
(root/'bind.json').write_text(json.dumps(dict(cfg=cfg,rest=rest),indent=1))
look=next(c for c in scene.collection.children if c.name.startswith('A '))
verts=[];faces=[];n=0;objects=[]
for o in look.objects:
    assert o.type=='MESH' and o.parent==rig
    for m in o.modifiers:assert m.type=='ARMATURE' and m.object==rig
    mesh=o.data;mesh.calc_loop_triangles()
    tri=np.empty(len(mesh.loop_triangles)*3,np.int32)
    mesh.loop_triangles.foreach_get('vertices',tri);faces.append(tri.reshape(-1,3)+n)
    groups=[index[g.name] for g in o.vertex_groups]
    first=n
    for v in mesh.vertices:
        g=v.groups;assert 0<len(g)<=2
        verts.append([*v.co,groups[g[0].group],groups[g[-1].group],1 if len(g)==1 else g[0].weight])
        n+=1
    objects.append([o.name,first,n,[g.name for g in o.vertex_groups]])
np.savez(root/'armor.npz',verts=np.array(verts,np.float32),faces=np.vstack(faces))
(root/'objects.json').write_text(json.dumps(objects))
print('STAGE',len(objects),n,sum(len(t) for t in faces),list(index))
