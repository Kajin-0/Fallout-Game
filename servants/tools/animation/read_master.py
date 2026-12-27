"""Blender 4.4, with auto-execution disabled. Read only the opened working copy."""
import hashlib
import json
import os
import sys
from pathlib import Path

import bpy
import numpy as np

def grab(seq, key, n, dtype='f'):
    a = np.empty(n*len(seq),dtype)
    seq.foreach_get(key,a)
    return a.reshape(-1,n)

def digest(a):
    return hashlib.sha256(a if isinstance(a,bytes) else np.ascontiguousarray(a).tobytes()).hexdigest()

def freeze(obj):
    mesh=obj.data
    mesh.calc_loop_triangles()
    v=grab(mesh.vertices,'co',3)
    record=dict(vertices=len(v),triangles=len(mesh.loop_triangles),
                vertex_order=digest(v),bounds=[v.min(0).tolist(),v.max(0).tolist()],
                faces=digest(grab(mesh.loop_triangles,'vertices',3,'i')),
                uv={u.name:digest(grab(u.data,'uv',2)) for u in mesh.uv_layers},
                material=digest(grab(mesh.polygons,'material_index',1,'i')),
                transform=np.array(obj.matrix_world).tolist())
    if mesh.shape_keys:
        record['keys']={key.name:dict(positions=digest(grab(key.data,'co',3)),value=key.value,
                                      relative=key.relative_key.name) for key in mesh.shape_keys.key_blocks}
    return record

def main():
    sc=bpy.context.scene
    prefix=sys.argv[-1]
    dest=Path(os.environ['D'])/'masters'/'registered'
    dest.mkdir(parents=True,exist_ok=True)
    objects=bpy.data.objects
    rigs=[o for o in sc.objects if o.type=='ARMATURE']
    rig=max(rigs,key=lambda r:len(r.data.bones))
    bind={b.name:dict(parent=b.parent.name if b.parent else None,rest=np.array(b.matrix_local).tolist(),
                      length=b.length,deform=b.use_deform) for b in rig.data.bones}
    packed={im.name:dict(size=list(im.size),color=im.colorspace_settings.name,
                         payload=digest(im.packed_file.data) if im.packed_file else None)
            for im in bpy.data.images if im.source=='FILE'}
    actions={a.name:dict(range=list(a.frame_range),curves=len(a.fcurves)) for a in bpy.data.actions}
    geometry={o.name:freeze(o) for o in sc.objects if o.type=='MESH'}
    report=dict(scene=Path(bpy.data.filepath).name,rig=rig.name,bones=bind,images=packed,actions=actions,geometry=geometry)
    print('Scene',prefix,rig.name,len(actions),'actions',len(packed),'images',len(geometry),'meshes',flush=True)
    (dest/f'{prefix}-scene.json').write_text(json.dumps(report,indent=2)+'\n')
    if prefix not in ('Vault','Combat'): return
    for obj in sc.objects:
        if obj.type=='MESH':obj.hide_viewport=True
    names=np.load(dest/'Vault.npz')['names'].tolist()
    table=json.loads((dest.parent/'controls/Vault-motion.json').read_text())
    table.update({'classic/'+key:range(num) for key,num in zip(['shift','punch','kick','react','interact'],[17,10,16,21,20])})
    table.update({k[:-4]+'/Run':range(21) for k in np.load(dest.parent/'controls/Vault-run.npz') if k.endswith('_mat')})
    if prefix=='Combat': table=np.load(dest.parent/'controls/Combat-fit.npz')
    sampled={}
    for label in table:
        name=label if prefix=='Vault' else 'Fit | '+label
        act=bpy.data.actions[name]
        stride=(2 if label.endswith('/Run') else 4) if prefix=='Vault' else 1
        rig.animation_data.action=act
        rig.update_tag()
        track=[]
        for i in range(len(table[label])):
            sc.frame_set(1+stride*i)
            track.append(np.asarray([rig.matrix_world@rig.pose.bones[n].matrix for n in names]))
        sampled[label]=np.stack(track)
    print('Sampled',len(sampled),sum(map(len,sampled.values())),flush=True)
    np.savez_compressed(dest/f'{prefix}-reopened.npz',**sampled)

if __name__=='__main__':main()
