"""Measure world-space contact on reopened Blender geometry at and between baked keys."""
from pathlib import Path
import bpy, os, json, numpy as np
R=Path(os.environ['R'])
out={}
cases={'body/RiseChest':(0,7),'body/RiseBack':(0,10),'body/Chest':(0,18),'body/Chunk':(0,21),'body/Forward':(1,5),'body/Back':(2,9),
       'spear/Thrust':(2,5),'smg10/Fire':(0,8),'huntingRifle/Fire':(0,7),
       'spear/Stop2':(0,3),'huntingRifle/Stop3':(0,3),'smg10/Stop7':(0,3)}
for name in 'Vault Jacket Leather Metal Combat Peasant T51b'.split():
 bpy.ops.wm.open_mainfile(filepath=str(R/'actors'/(name+'.blend')))
 actor=bpy.data.objects['Gate · '+name]
 scene=bpy.context.scene
 def surface(obj):
  model=bpy.data.objects[obj].evaluated_get(bpy.context.evaluated_depsgraph_get())
  mesh=model.data
  arr=np.empty((len(mesh.vertices),3),'f')
  mesh.vertices.foreach_get('co',arr.ravel())
  mat=np.asarray(model.matrix_world)
  return 1000*(arr@mat[:3,:3].T+mat[:3,3])
 feet=[]
 # Body group order is set by the exported bind palette.
 for j in [14,18]:
  feet.append(np.array([v.index for v in bpy.data.objects[name].data.vertices if sum(g.weight for g in v.groups if g.group in (j,j+1))>.65]))
  assert len(feet[-1])>20
 def zmin(v):return round(float(v[:,2].min()),3)
 rows=out[name]=[]
 for clip,(a,b) in cases.items():
  actor.animation_data.action=bpy.data.actions[clip];actor.update_tag()
  for i in range(4*a,4*b+1):
   scene.frame_set(1+i)
   target=name
   if clip=='body/Chest' and i>=12:target='Variant · '+('Entry' if i<28 else 'Chest')
   if clip=='body/Chunk' and i>=4:target='Variant · Chunk'
   if target!=name:bpy.data.objects[target].hide_set(False)
   body=surface(target)
   if target!=name:bpy.data.objects[target].hide_set(True)
   h=[zmin(surface('Palm.'+side)) for side in 'RL']
   boots=[zmin(body[foot]) for foot in feet] if target==name else []
   if target=='Variant · Chunk':h=h[1:]
   rows.append(dict(clip=clip,key=i/4,solesMm=boots,palmsMm=h,lowestMm=min(zmin(body),*h)))
 print('Interkeys',name,len(rows),min((x['lowestMm'],x['clip'],x['key']) for x in rows),max((x['lowestMm'],x['clip'],x['key']) for x in rows),flush=True)
(R/'proof/interkeys.json').write_text(json.dumps(out,indent=1))
