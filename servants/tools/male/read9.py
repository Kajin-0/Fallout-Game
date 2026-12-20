"""Evaluate the skinned Blender surface at each quarter key of the brow wipe."""
import numpy as np,bpy,os,sys
from pathlib import Path
root=Path(os.environ['O'])
rig=bpy.data.objects['Gate · Vault']
skin=bpy.data.objects['Vault']
left=bpy.data.objects['Palm.L']
scene=bpy.context.scene
names=np.load(root/'Vault.npz')['names']
def mesh(obj):
 m=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
 v=np.empty((len(m.vertices),3),'f')
 m.vertices.foreach_get('co',v.ravel())
 return v
rig.animation_data.action=bpy.data.actions['pistol/Idle']
rig.update_tag()
samples=[];hands=[];joints=[]
for i in range(41):
 scene.frame_set(1+i)
 samples.append(mesh(skin))
 hands.append(mesh(left))
 joints.append([np.array(rig.pose.bones[k].matrix) for k in names])
 assert np.isfinite(samples[-1]).all()
w=np.zeros((len(samples[0]),len(names)),'f')
for i,v in enumerate(skin.data.vertices):
 for g in v.groups:w[i,g.group]=g.weight
bind=np.empty_like(samples[0]);skin.data.shape_keys.key_blocks[1].data.foreach_get('co',bind.ravel())
np.savez(root/(sys.argv[-1]+'-evaluated.npz'),joints=joints,hands=hands,skin=samples,w=w,v=bind)
print('Evaluated',len(samples),len(samples[0]),len(hands[0]))
