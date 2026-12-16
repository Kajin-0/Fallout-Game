"""Verify closed castings, rigid motion, and floor clearance before rendering."""
import bmesh
from mathutils import Vector


def check(scene, first):
    parts = [ob for ob in scene.objects if ob.type == 'MESH' and not ob.hide_render]
    triangles = 0
    boots = {'bootL': [], 'bootR': []}
    for ob in parts:
        mesh = ob.data
        mesh.calc_loop_triangles()
        triangles += len(mesh.loop_triangles)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.normal_update()
        assert all(face.calc_area() > 1e-11 for face in bm.faces), ob.name
        assert all(edge.is_manifold for edge in bm.edges), ob.name
        assert bm.calc_volume(signed=True) > 0, ob.name
        bm.free()
        if ob.parent.name in boots:
            boots[ob.parent.name].append(ob)

    contact, swing = [], []
    for i in range(8):
        scene.frame_set(first + i)
        root = scene.objects['root'].matrix_world
        assert root.translation.length < 1e-6
        for ob in parts:
            scale = ob.matrix_world.to_scale()
            assert (scale - Vector((1, 1, 1))).length < 1e-5, ob.name
        for name, pieces in boots.items():
            height = min((ob.matrix_world @ v.co).z
                         for ob in pieces for v in ob.data.vertices)
            phase = (i + (4 if name == 'bootL' else 0)) % 8
            (contact if phase <= 4 else swing).append(1000 * height)
    error = max(map(abs, contact))
    assert error < 2 and min(swing) > 30, (contact, swing)
    print(f'Walk {first}–{first + 7}, {len(parts)} rigid pieces, {triangles} triangles, '
          f'max contact error {error:.2f} mm, swing {min(swing):.2f}–{max(swing):.2f} mm')
