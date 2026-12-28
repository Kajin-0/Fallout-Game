"""Blender mesh and beauty export. Uses the open scene and keyed poses."""
import numpy as np, bpy
PILOTS=['E3','SE3','SE2','SE4','E7']
def extract(g):
    deps=bpy.context.evaluated_depsgraph_get()
    verts=[];norms=[];faces=[];idx=[];names=[];bones=[];n=0
    for obj in g['cols']['rig'].objects:
        o=obj.evaluated_get(deps);mesh=o.data
        mesh.calc_loop_triangles()
        W=np.asarray(o.matrix_world)
        V=np.empty(3*len(mesh.vertices),'f4');N=np.empty_like(V)
        mesh.vertices.foreach_get('co',V);mesh.vertices.foreach_get('normal',N)
        T=np.empty(3*len(mesh.loop_triangles),'i4')
        mesh.loop_triangles.foreach_get('vertices',T)
        verts.append(V.reshape(-1,3)@W[:3,:3].T+W[:3,3])
        norms.append(N.reshape(-1,3)@np.linalg.inv(W[:3,:3]))
        faces.append(T.reshape(-1,3)+n)
        idx.append(np.full(len(T)//3,len(names),np.int32));n+=len(V)//3
        names.append(obj.name);bones.append(obj.vertex_groups[0].name)
    return dict(xyz=np.vstack(verts).astype('f4'),norm=np.vstack(norms).astype('f4'),
                tri=np.vstack(faces),objectIds=np.concatenate(idx),names=names,bones=bones)
def export(g):
    out=g['out'];save=g['save'];rig=g['rig']
    for k in PILOTS:
        g['pose']('rig',k)
        scene=g['scene'];x=g['capture']('rig')
        x['world']=np.asarray(rig.matrix_world).tolist()
        d=out/k;d.mkdir(exist_ok=True)
        save(d/'capture.json',x)
        np.savez(d/'surface.npz',**extract(g))
        g['render'](d/'beauty.png',4,40)
        print('CONDITION',k,flush=True)
