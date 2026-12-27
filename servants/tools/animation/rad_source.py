"""Read the registered scorpion's three undisplaced Rest buffers.

Only unmodified data blocks from the private copy are read. No historical
modifier, decimation, shape animation or embedded script is evaluated here.
"""
import sys
import json
from pathlib import Path
import bpy
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parent))
from source_mesh import read,digest


def export(folder):
    folder=Path(folder)
    path=Path(bpy.data.filepath)
    sha=digest(path.read_bytes())
    if sha!=(folder/'APPROVED.sha256').read_text().split()[0]:raise ValueError('Unexpected revision')
    report=dict(sha256=sha,file=path.name,parts={},maps={})
    for i,key in enumerate(['Adult | Carapace, pincers and stinger','Pair 1','Pair 3']):
        ob=bpy.data.objects[key]
        m=ob.data
        m.calc_loop_triangles()
        shape=m.shape_keys.key_blocks
        v=read(shape['Rest'].data,'co',3)
        f=read(m.loop_triangles,'vertices',3,'i')
        uv=read(m.uv_layers.active.data,'uv',2)[read(m.loop_triangles,'loops',3,'i')]
        if len(v)!=len(m.vertices) or (f>=len(v)).any():raise ValueError('Invalid input')
        data=dict(v=v,faces=f,uv=uv)
        ids=[n.image.name for slot in m.materials for n in slot.node_tree.nodes if n.type=='TEX_IMAGE' and n.image]
        info=report['parts'][key]=dict(index=i,bounds=[v.min(0).tolist(),v.max(0).tolist()],
            n=len(v),faces=len(f),matrix=np.array(ob.matrix_world).tolist(),
            buffers={k:digest(a) for k,a in data.items()},maps=ids,keys={k.name: digest(read(k.data,'co',3)) for k in shape})
        print(i,key,len(v),len(f),len(shape),ids,info['bounds'])
        np.savez(folder/('rest%d.npz'%i),**data)
    for n in set(x for item in report['parts'].values() for x in item['maps']):
        tex=bpy.data.images[n]
        if not tex.packed_file:raise ValueError('Missing embedded surface')
        report['maps'][n]=dict(sha256=digest(tex.packed_file.data),
                               color=tex.colorspace_settings.name,size=list(tex.size))
    image,=[n for n,m in report['maps'].items() if m['color']=='sRGB']
    (folder/'albedo.image').write_bytes(bpy.data.images[image].packed_file.data)
    (folder/'rest.json').write_text(json.dumps(report,indent=1)+'\n')


if __name__=='__main__':
    export(sys.argv[-1])
