"""Read a verified copy of a packed Meshy original without evaluating its scene.

Use Blender in factory/background mode with autoexec disabled. The cache and
audit include all textures. No mesh operators or pose evaluation are needed.
"""
from pathlib import Path
import hashlib
import json
import sys

import bpy
import numpy as np


def digest(data):
    return hashlib.sha256(memoryview(data)).hexdigest()


def read(seq, key, stride, dtype='f'):
    data = np.empty(len(seq)*stride, dtype)
    seq.foreach_get(key, data)
    return data.reshape(-1, stride)


def main(root, expected):
    src = Path(bpy.data.filepath)
    assert len(expected) == 64 and digest(src.read_bytes()) == expected
    actors = [ob for ob in bpy.context.scene.objects if ob.type == 'MESH']
    if len(actors) != 1:
        raise ValueError('Review multi-mesh actors separately')
    ob = actors[0]
    mesh = ob.data
    assert not mesh.shape_keys and not ob.modifiers and not ob.vertex_groups
    mesh.calc_loop_triangles()
    assert len(mesh.uv_layers) == 1
    assert len(mesh.polygons) == len(mesh.loop_triangles)
    v = read(mesh.vertices, 'co', 3)
    faces = read(mesh.loop_triangles, 'vertices', 3, 'i')
    loops = read(mesh.loop_triangles, 'loops', 3, 'i')
    uv = read(mesh.uv_layers.active.data, 'uv', 2)[loops]
    ids = read(mesh.polygons, 'material_index', 1, 'i')
    assert len(mesh.materials) == 1 and not ids.any()
    dest = Path(root)
    dest.mkdir(parents=True, exist_ok=True)
    maps = {}
    for im in bpy.data.images:
        if im.source != 'FILE':
            continue
        assert im.packed_file
        data = im.packed_file.data
        maps[im.name] = dict(digest=digest(data), size=list(im.size),
                             space=im.colorspace_settings.name)
        if im.colorspace_settings.name == 'sRGB':
            (dest/'albedo.image').write_bytes(data)
    assert sum(rec['space']=='sRGB' for rec in maps.values()) == 1
    cache = dict(v=v, faces=faces, uv=uv, ids=ids)
    report = dict(file=src.name, sha256=expected, object=ob.name,
                  bounds=[v.min(0).tolist(), v.max(0).tolist()],
                  vertices=len(v), triangles=len(faces), maps=maps,
                  world=np.array(ob.matrix_world).tolist(),
                  material=mesh.materials[0].name, uv_layer=mesh.uv_layers.active.name,
                  fingerprint={k:digest(a) for k,a in cache.items()})
    for k,a in cache.items():
        np.save(dest/(k+'.npy'), a, allow_pickle=False)
    (dest/'source.json').write_text(json.dumps(report, indent=2)+'\n')
    print('ORIGINAL',dest.name, len(v), v.min(0), v.max(0),flush=True)


if __name__ == '__main__':
    main(*sys.argv[sys.argv.index('--')+1:])
