import bpy,json,os,numpy as np
out={}
for key in ['Vault','T51b','Leather','Jacket','Combat']:
 fn='rigs/Rig16_'+key+'.blend'
 bpy.ops.wm.open_mainfile(filepath=os.path.abspath(fn),use_scripts=False)
 s=bpy.context.scene
 rig=next(o for o in s.objects if o.type=='ARMATURE')
 records=json.load(open('proof/'+key+'-bones.json'))
 # Appended local datablocks keep a weak history of their origin. Verify the packed images independently.
 weak={os.path.abspath(bpy.path.abspath(block.library_weak_reference.filepath)) for group in (bpy.data.meshes,bpy.data.images,bpy.data.materials,bpy.data.objects,bpy.data.node_groups) for block in group if block.library_weak_reference}
 paths=[p for p in bpy.utils.blend_paths(absolute=True,packed=False) if p and not os.path.isfile(p) and p not in weak]
 assert not bpy.data.libraries
 packed=[im for im in bpy.data.images if im.source=='FILE']
 assert all(im.packed_files and min(im.size)>0 for im in packed)
 actionKeys={'kick':('31 | Kick',16),'dodge':('32 | Dodge',8),'hit':('33 | Hit',4),'down':('34 | Down',1)}
 assert len(rig.pose.bones)==20 and s.render.fps==48
 diff=0
 for clip,(name,n) in actionKeys.items():
  a=bpy.data.actions[name]
  assert len(a.fcurves)==140
  assert min(len(q.keyframe_points) for q in a.fcurves)==n
  if clip=='kick':assert a.pose_markers['Contact'].frame==19
  rig.animation_data.action=a;rig.update_tag()
  for i in range(n):
   s.frame_set(3*i+1)
   for b in rig.pose.bones:
    diff=max(diff,float(np.linalg.norm(np.array(b.head)-records[clip+str(i)][b.name])))
 vis=[o for o in s.objects if o.type=='MESH' and not o.hide_render]
 out[key]=dict(packed_images=len(packed),weak_provenance=len(weak),active_mesh_count=len(vis),verts=sum(len(o.data.vertices) for o in vis),missing_paths=paths,max_joint_error=diff,actions=list(bpy.data.actions.keys()),size=os.stat(fn).st_size)
 print(key,out[key],flush=True)
 assert diff<.00001 and vis and not paths
json.dump(out,open('proof/rigs.json','w'),indent=2)
