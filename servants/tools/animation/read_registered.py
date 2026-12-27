"""Read unmodified mesh data and bone groups from a private Blender copy.

The existing registered Blender geometry is used as data only. Do not
evaluate poses, drivers, modifier stacks or animation code in this file.
"""
from pathlib import Path
import json
import sys
import hashlib

import bpy
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
from source_mesh import read, digest


def dump(dst, key, reference):
    src = Path(bpy.data.filepath)
    scene = bpy.context.scene
    out = Path(dst)
    meshes = sorted((o for o in scene.objects if o.type=='MESH'),
                    key=lambda o:-len(o.data.vertices))
    ob = (next(o for o in meshes if o.name==key)
          if reference!='-' else meshes[0])
    m = ob.data
    m.calc_loop_triangles()
    v = read(m.vertices,'co',3)
    f = read(m.loop_triangles,'vertices',3,'i')
    uv = read(m.uv_layers.active.data,'uv',2)[read(m.loop_triangles,'loops',3,'i')]
    order = (np.load(reference)['names'].tolist() if reference!='-' else
             [g.name for g in ob.vertex_groups])
    w = np.zeros((len(v),len(order)),'f')
    mapping = {g.index:order.index(g.name) for g in ob.vertex_groups if g.name in order}
    for i,point in enumerate(m.vertices):
        for g in point.groups:
            if g.group in mapping:
                w[i,mapping[g.group]] = g.weight
    textures = {im.name:dict(sha256=digest(im.packed_file.data),size=list(im.size),
                             color=im.colorspace_settings.name)
                for im in bpy.data.images if im.packed_file}
    geo = dict(v=v,faces=f,weights=w,uv=uv)
    arm = next((o for o in scene.objects if o.type=='ARMATURE'),None)
    audit = dict(actor=key, mesh=ob.name, sha256=digest(src.read_bytes()),
                 meshes={o.name:len(o.data.vertices) for o in meshes},
                 polygons=len(f), matrix=np.array(ob.matrix_world).tolist(),
                 bounds=[v.min(0).tolist(),v.max(0).tolist()],
                 buffers={k:digest(arr) for k,arr in geo.items()},
                 maps=textures,groups=order,
                 actions={a.name:list(a.frame_range) for a in bpy.data.actions},
                 rest={b.name:np.array(b.matrix_local).tolist() for b in arm.data.bones} if arm else {})
    print('REGISTERED',key,ob.name,len(v),len(f),len(order),len(audit['actions']),len(meshes),flush=True)
    (out/f'{key}-bind.json').write_text(json.dumps(audit,indent=1)+'\n')
    np.savez(out/f'{key}-bind.npz',**geo,names=order)
    if reference=='-':
        im=next(im for im in bpy.data.images if im.packed_file and im.colorspace_settings.name=='sRGB')
        (out/f'{key}.image').write_bytes(im.packed_file.data)


if __name__=='__main__':
    dump(*sys.argv[sys.argv.index('--')+1:])
