"""Check the three alternate skins against the actual animated Blender meshes."""
import numpy as np,os,json
from pathlib import Path
R=Path(os.environ['R']);O=Path(os.environ['O'])
cases=[('Entry','Chest',3),('Chest','Chest',7),('Chest','Chest',18),('Chunk','Chunk',1),('Chunk','Chunk',13),('Chunk','Chunk',21)]
skins='Vault Jacket Leather Metal Combat Peasant T51b'.split()
try:import bpy
except ImportError:
 from rig import Rig
 from damage import apply
 for s in skins:
  q=Rig(s);raw=np.load(O/(s+'-keys.npz'))
  checks={}
  for kind,clip,i in cases:
   part=dict(np.load(O/(s+'-'+kind+'.npz')))
   m=raw['body/'+clip][i].astype(float)
   q.p=m[:,:3,3];q.d=m[:,:3,:3]@np.linalg.inv(q.zero[:,:3,:3])
   checks[kind+str(i)]=apply(q,part)
  np.savez(O/(s+'-variants.npz'),**checks)
else:
 result={}
 for s in skins:
  bpy.ops.wm.open_mainfile(filepath=str(R/'actors'/(s+'.blend')))
  ref=np.load(O/(s+'-variants.npz'))
  scene=bpy.context.scene;actor=bpy.data.objects['Gate · '+s]
  table=result[s]=[]
  for kind,clip,i in cases:
   actor.animation_data.action=bpy.data.actions['body/'+clip];actor.update_tag()
   obj=bpy.data.objects['Variant · '+kind]
   assert obj.hide_render and obj.hide_get()
   obj.hide_set(False)
   scene.frame_set(1+4*i)
   mesh=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
   v=np.empty((len(mesh.vertices),3),'f');mesh.vertices.foreach_get('co',v.ravel())
   err=1000*np.linalg.norm(ref[kind+str(i)]-v,axis=1)
   table.append(dict(key=i,variant=kind,vertices=len(v),mmMax=float(err.max()),floorMm=float(v[:,2].min()*1000)))
   obj.hide_set(True)
  print('Variants',s,max(row['mmMax'] for row in table),flush=True)
 (R/'proof/variants.json').write_text(json.dumps(result,indent=1))
 assert max(row['mmMax'] for t in result.values() for row in t)<.05
