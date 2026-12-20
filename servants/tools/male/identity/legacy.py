"""Sample the legacy cells from their source actions, without evaluating the render mesh."""
import bpy,os,sys,numpy as np
from pathlib import Path
O=Path(os.environ['O']);name=sys.argv[-1]
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
names=np.load(O/(name+'.npz'))['names']
for o in bpy.context.scene.objects:
 if o.type=='MESH':o.hide_viewport=True
poses={}
if name=='Vault':
 for stem,num in zip(['shift','punch','kick','react','interact'],[17,10,16,21,20]):
  rig.animation_data.action=bpy.data.actions['classic/'+stem];rig.update_tag()
  track=[]
  for i in range(num):
   bpy.context.scene.frame_set(1+4*i)
   track.append([np.array(rig.pose.bones[n].matrix) for n in names])
  poses[stem]=track
for key,frames in [('01',[1]),('19',range(1,33,4)),('11',range(1,33,2)),('20',range(4,26,3)),('31',range(1,47,3)),('33',[1,4,7,10]),('34',[1]),('32',range(1,23,3)),('51',range(1,34,4)),('52',range(1,42,4))]:
 act=next((a for a in bpy.data.actions if a.name.startswith(key+' |')),None)
 if not act:continue
 rig.animation_data.action=act;rig.update_tag()
 track=[]
 for i in frames:
  bpy.context.scene.frame_set(i)
  track.append([np.array(rig.matrix_world@rig.pose.bones[n].matrix) for n in names])
 poses[key]=track
print(name,list(poses.keys()))
np.savez(O/(name+'-classic.npz'),**poses)
