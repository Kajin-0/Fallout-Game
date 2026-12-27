"""Read only detached armature transforms from archived heavy registrations."""
from pathlib import Path
import hashlib,json,sys
import bpy,numpy as np

dest=Path(sys.argv[-1])
scene=bpy.context.scene
for o in scene.objects:
    if o.type=='MESH':o.hide_viewport=True
obj=max([a for a in scene.objects if a.type=='ARMATURE'],key=lambda x:len(x.data.bones))
obj.animation_data_create()
names=json.loads((dest.parent/'actions-v4/Vault/rest.json').read_text())['names']
info={k.name:list(k.frame_range) for k in bpy.data.actions}
print('Heavy',bpy.path.basename(bpy.data.filepath),len(obj.data.bones),list(info)[:10],flush=True)
with Path(bpy.data.filepath).open('rb') as f:
    report=dict(archive=hashlib.file_digest(f,'sha256').hexdigest(),action_ranges=info,
                subjects={o.name:len(o.data.vertices) for o in scene.objects if o.type=='MESH'},
                armature=obj.name,names=names)
data={'bind':np.array([obj.matrix_world@obj.data.bones[n].matrix_local for n in names])}
for k,index in [('01',[1]),('10',range(1,33,4)),('11',range(1,33,2))]:
    action=next((a for a in bpy.data.actions if a.name.startswith(k+' |')),None)
    if not action:continue
    obj.animation_data.action=action
    obj.update_tag()
    result=[]
    for i in index:
        scene.frame_set(i)
        result.append(np.array([obj.matrix_world@obj.pose.bones[n].matrix for n in names]))
    data[k]=np.stack(result)
path=dest/Path(bpy.data.filepath).stem
path.with_suffix('.json').write_text(json.dumps(report,indent=1)+'\n')
np.savez(path.with_suffix('.npz'),**data)
