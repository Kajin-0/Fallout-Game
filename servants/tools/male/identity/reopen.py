import bpy,numpy as np,os,json
from pathlib import Path
from mathutils import Vector
O=Path(os.environ['O']);F=Path(os.environ['F'])
scene=bpy.context.scene;rig=bpy.data.objects['Gate · Vault'];actions=bpy.data.actions
images=[a for a in bpy.data.images if a.source=='FILE']
assert all(a.packed_file for a in images)
assert len(actions)==108
result={'packed':len(images),'actions':len(actions),'tests':[]}
for i in range(5):
 scene['Identity']=i;scene.update_tag()
 for k,fr in [('classic/shift',1),('pistol/Idle',17),('huntingRifle/Fire',5),('free/Run',7),('body/Prone',1)]:
  rig.animation_data.action=actions[k];rig.update_tag()
  scene.frame_set(fr);bpy.context.view_layer.update()
  seen=[key for key in 'ABCD' if not bpy.data.objects['Face '+key].hide_render]
  assert seen==(['ABCD'[i-1]] if i else []),(i,k,seen)
  assert bpy.data.objects['Vault'].modifiers['Interchangeable head'].show_render==(i>0)
  if i:
   face=bpy.data.objects['Face '+seen[0]]
   groom=bpy.data.objects['Groom '+seen[0]]
   assert not groom.hide_render and len(face.data.uv_layers)==1
   g=bpy.context.evaluated_depsgraph_get()
   mesh=face.evaluated_get(g).data
   assert len(mesh.vertices)==9500 and len(mesh.polygons)==9498
   assert all(p.loop_total==4 for p in mesh.polygons)
   v=np.empty((9500,3),'f');mesh.vertices.foreach_get('co',v.ravel())
   data=np.load(O/f'shape{i-1}.npz')
   transforms=np.array([rig.pose.bones[n].matrix@rig.data.bones[n].matrix_local.inverted() for n in ['pelvis','torso','neck','head']])
   pred=np.einsum('ni,ijk,nk->nj',data['w'],transforms[:,:3,:],np.c_[data['v'],np.ones(len(v))])
   diff=abs(v-pred).max();assert diff<1.e-5,(k,diff)
   result['tests'].append([i,k,float(diff)])
  if k=='classic/shift' and i and 'render' in __import__('sys').argv:
   scene.camera.location=(1.7,3.2,2.22);scene.camera.rotation_euler=(Vector((0,0,1.635))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
   scene.camera.data.ortho_scale=.413
   scene.render.resolution_x=540;scene.render.resolution_y=600;scene.cycles.samples=12
   scene.render.image_settings.file_format='PNG';scene.render.filepath=str(O/f'blend{i}.png');scene.render.film_transparent=True
   bpy.ops.render.render(write_still=True)
scene['Groom']=False;scene['Beard']=False;scene.update_tag();scene.frame_set(1);bpy.context.view_layer.update()
assert bpy.data.objects['Groom D'].hide_render and bpy.data.objects['Beard D'].hide_render
(F/'reopen.json').write_text(json.dumps(result,indent=2))
print('PASS',len(actions),'actions',len(images),'packed images',len(result['tests']),'pose comparisons')
