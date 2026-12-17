# Inspect the saved, reopened mesh and animation, independently of render output.
import bpy,numpy as np,sys,json
k=sys.argv[-1];o=bpy.data.objects[k];a=o.parent;s=bpy.context.scene
assert a and a.type=='ARMATURE' and len(o.vertex_groups)==20 and o.find_armature()==a
assert all(v.groups for v in o.data.vertices)
images=[n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE']
assert all(im.packed_file for im in images)
report={'vertices':len(o.data.vertices),'faces':len(o.data.polygons),'maps':[(im.name,im.colorspace_settings.name) for im in images],'actions':{},'boots':[]}
def xyz(mesh):
 arr=np.empty((len(mesh.vertices),3),'f');mesh.vertices.foreach_get('co',arr.ravel())
 assert np.isfinite(arr).all()
 return arr
p=xyz(o.data)
edge=np.empty((len(o.data.edges),2),'i');o.data.edges.foreach_get('vertices',edge.ravel())
def lengths(v):return np.linalg.norm(v[edge[:,0]]-v[edge[:,1]],axis=1)
l=lengths(p)
for code,n,step in ([('01',1,1),('11',16,2),('20',10,3),('31',16,3),('32',8,3),('33',4,3),('34',1,1)] if k=='Metal' else [('01',1,1),('19',8,4)]):
 act=next(t for t in bpy.data.actions if t.name.startswith(code+' |'))
 a.animation_data.action=act;a.update_tag()
 max_growth=0;poses=set()
 for i in range(n):
  s.frame_set(1+i*step);bpy.context.view_layer.update()
  q=xyz(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data)
  assert q.shape==p.shape and np.abs(q).max()<2.5
  poses.add(q[::15].round(4).tobytes())
  max_growth=max(float(np.max(lengths(q)-l)),max_growth)
  if code in ['11','19']:
   report['boots'].append(float(q[:,2].min()))
 report['actions'][act.name]={'samples':n,'distinct':len(poses),'maxEdgeGrowthCm':round(100*max_growth,3)}
 if code in ['11','19']:assert len(poses)==n
assert max(map(abs,report['boots']))<.001
json.dump(report,open('proof/'+k+'-reopened.json','w'),indent=1,allow_nan=False)
print('Checked',k,report['actions'])
