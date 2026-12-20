"""Read the unweighted source in Blender with auto-execution disabled."""
import os
from pathlib import Path

import bpy
import numpy as np

out = Path(os.environ['O'])
out.mkdir(parents=True, exist_ok=True)
head, = [o for o in bpy.context.scene.objects if o.type == 'MESH' and len(o.data.vertices) == 9500]
mesh = head.data
assert len(mesh.polygons) == 9498 and len(mesh.uv_layers) == 1 and not head.vertex_groups
v = np.array([head.matrix_world @ vertex.co for vertex in mesh.vertices])
f = np.array([p.vertices[:] for p in mesh.polygons])
assert f.shape == (9498, 4)
uv = np.array([loop.uv[:] for loop in mesh.uv_layers.active.data]).reshape(len(f), 4, 2)
np.savez(out / 'base.npz', v=v, f=f, uv=uv)
for suffix in ('', '_metallic', '_normal', '_roughness'):
    name = 'texture_0' + suffix + '.png'
    image = bpy.data.images[name]
    assert tuple(image.size) == (4096, 4096) and image.packed_file
    (out / name).write_bytes(image.packed_file.data)
print('Source', v.shape, f.shape, uv.shape, head.matrix_world)
