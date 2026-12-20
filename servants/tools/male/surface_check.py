"""Run with the rig environment first and Blender 4.4.3 second. Reads packed files with auto-execution disabled."""
import numpy as np,os,json,sys
from pathlib import Path
O=Path(os.environ['O'])
R=Path(os.environ['R'])
actors='Vault Jacket Leather Metal Combat Peasant T51b'.split()
cases=[('huntingRifle/Raise',3),('huntingRifle/Idle',4),('huntingRifle/FireHigh',1),('huntingRifle/Idle',13),('huntingRifle/FireHigh',0),('huntingRifle/Stop2',2),('spear/Stop6',1),('smg10/Stop0',1),('huntingRifle/Walk',3),('smg10/Fire',1),('smg10/Fire',5),('smg10/Walk',0),('spear/Thrust',4),('spear/Equip',5),('spear/Throw',4),('pistol/High',3),('pistol223/Low',2),('plasmaPistol/Walk',4),('body/Climb',1),('body/Climb',7),('body/Back',4),('body/Forward',3),('body/RiseBack',3),('body/RiseBack',6),('body/RiseBack',10),('body/RiseChest',6)]
cases.extend([('spear/Equip',2),('spear/Equip',4),('body/Climb',5),('body/Chunk',17)])
try:
 import bpy
except ImportError:
 from rig import Rig
 for s in actors:
  poses=np.load(O/(s+'-keys.npz'))
  q=Rig(s);res=[]
  for k,i in cases:
   m=poses[k][i].astype(float);q.p=m[:,:3,3]
   q.d=m[:,:3,:3]@np.linalg.inv(q.zero[:,:3,:3])
   res.append(q.skin().astype('f'))
  np.save(O/(s+'-surface.npy'),res)
else:
 out={}
 for s in actors:
  bpy.ops.wm.open_mainfile(filepath=str(R/'actors'/(s+'.blend')))
  assert bpy.data.materials[s+' original albedo'].node_tree.nodes.get('Image Texture').image.packed_file
  scene=bpy.context.scene;actor=bpy.data.objects['Gate · '+s]
  track=json.load(open(O/(s+'-motion.json')))
  poses=np.load(O/(s+'-keys.npz'))
  surf=np.load(O/(s+'-surface.npy'),mmap_mode='r')
  rows=out[s]=[]
  def delta(obj,ref):
   mesh=bpy.data.objects[obj].evaluated_get(bpy.context.evaluated_depsgraph_get()).data
   assert len(mesh.vertices)==len(ref)
   arr=np.empty((len(ref),3),'f');mesh.vertices.foreach_get('co',arr.ravel())
   return np.round(np.percentile(1000*np.linalg.norm(arr-ref,axis=1),[50,99,100]),6).tolist()
  for n,(k,i) in enumerate(cases):
   actor.animation_data.action=bpy.data.actions[k];actor.update_tag()
   scene.frame_set(1+4*i)
   row={'clip':k,'key':i,'bodyMmMedianP99Max':delta(s,surf[n])}
   prop=track[k][i]['prop']
   if prop:
    name=k.split('/')[0]
    v=poses[name+'0']@np.array(prop[3:]).reshape(3,3).T+prop[:3]
    row['propMmMedianP99Max']=delta(name,v)
   rows.append(row)
  print('Surface',s,'body',max((x['bodyMmMedianP99Max'][2],x['clip'],x['key']) for x in rows),'prop',max(x.get('propMmMedianP99Max',[0,0,0])[2] for x in rows),flush=True)
 (R/'proof/surfaces.json').write_text(json.dumps(out,indent=1))
 for key,rows in out.items():
  assert len(rows)==len(cases)
  assert max(r['bodyMmMedianP99Max'][-1] for r in rows)<.05,key
  assert max(r.get('propMmMedianP99Max',[0])[-1] for r in rows)<.01,key
