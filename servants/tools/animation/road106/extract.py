# Extract evaluated geometry including every corrective driver. Run from the verified copy.
exec(open('scripts/lut.py').read())
scene=bpy.data.scenes['SK01   |   P08 skinned Junkie'];activate(scene)
K=objects(scene,4);arm=scene.objects['SK01']
acts=read('data/actions.csv')
keys=read('data/shape_map.csv')
assert len(keys)==446 and len(acts)==31 and len(K)==7 and len(bpy.data.actions)==62
assert len(arm.data.bones)==198 and not scene.render.use_persistent_data
assert sum(len(o.data.shape_keys.key_blocks)-1 for o in K.values() if o.data.shape_keys)==446
for a in acts:
 t=bpy.data.actions[a['retarget']]
 assert abs(t.frame_range[1]-float(a['source_end']))<.00001 and len(t.fcurves)==int(a['channels'])
for k,o in K.items():
 m=ev(o);m.calc_loop_triangles()
 slots=arr(m.polygons,'material_index',1,'i').ravel()[arr(m.loop_triangles,'polygon_index',1,'i').ravel()]
 np.savez(tmp/('geo'+k),f=arr(m.loop_triangles,'vertices',3,'i'),slot=slots,uv=uv(m))
assert all(not o.hide_render and o.modifiers[0].object==arm for o in K.values())
plan=[];out=[]
spec=load(os.environ['W']+'/rig/junkie-j08/sequence.json')
for n,tag,title,zero in [(28,'I','Idle',1),(30,'W','Walk',1),(29,'P','Punch',3.4),(27,'H','Hit',2.92),(31,'S','Transition',1)]:
 a=acts[n-1];assert a['source']==spec['actions'][tag] and a['archive']=='0'
 arm.animation_data.action=bpy.data.actions[a['retarget']]
 stop=round(float(a['end']),5)
 times=sorted({round(float(f),6) for f in [*np.arange(zero,stop-.00001,1),stop,*(f for f,h in spec['frames'][tag] if f>=zero)]})
 for f in times:
  scene.frame_set(int(f),subframe=f-int(f));update()
  assert all(d.driver.is_valid for o in K.values() if o.data.shape_keys for d in o.data.shape_keys.animation_data.drivers)
  q={}
  for k,o in K.items():
   m=ev(o);m.calc_loop_triangles();q[k]=arr(m.vertices)
   q['t'+k]=arr(m.loop_triangles,'vertices',3,'i');q['l'+k]=arr(m.loop_triangles,'loops',3,'i')
   assert np.isfinite(q[k]).all()
  i=len(plan);np.savez(tmp/f'K{i}.npz',**q)
  flags=[float(arm[r['property']]) for r in keys]
  plan.append(dict(id=i,n=n,name=title,f=f,ms=round((f-zero)*1000/24,5),digest=sig(np.concatenate([q[k]for k in sorted(K)])),relief=sum(abs(v)>.00001 for v in flags),floor=float(q['01'][:,2].min()*1000)))
 print(title,len(times),flush=True)
table(Path(os.environ['A'])/'evaluated.csv',plan)
save(tmp/'plan.json',plan)
print('PASS cold load, 7 surfaces, 19 files, 446 shapes, 31 takes. Exported',len(plan),'times, no archives.')
